// Seeds a local database for development from the JSON files in data/seed:
//   users.json     accounts with their passwords and roles
//   catalog.json   developers, flightsims, addons (aircraft included), addon
//                  groups and airlines (see dev-seed-catalog.ts)
//   pictures.json  pictures trimmed from a production export, with owner,
//                  screening state and catalog references spelled out
// References between the files use natural keys (usernames, flightsim short
// names, addon name + main developer + labels, airline names, airport idents)
// and are checked before anything is written.
//
// Images are mirrored from the production CDN into the MiniStack cdn bucket
// and cached under data/seed-images, so re-runs do not download again.
//
// Re-runnable: seed users are matched by e-mail or username and deleted first,
// which cascades to their pictures, screenings and roles. Airports come from
// the airports:* scripts, references to ones missing locally are nulled.
import 'dotenv/config';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { eq, inArray, or, type InferInsertModel } from 'drizzle-orm';
import { createDb } from '../src/index';
import {
  addonsPicturesRelations,
  airports,
  pictureScreenings,
  pictures,
  userRoles,
  users,
  userRoleEnum,
  screenerActionEnum,
  pictureStatusEnum,
} from '../src/schema';
// From source: the package entry points at dist, which needs a build first.
import { buildRejectionLines } from '../../shared/src/rejectionReasons';
import {
  addonKey,
  flightsimEntry,
  loadCatalog,
  seedCatalog,
  type AddonRef,
  type CatalogData,
} from './dev-seed-catalog';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SEED_DIR = path.join(__dirname, 'data', 'seed');
const IMAGE_CACHE_DIR = path.join(__dirname, 'data', 'seed-images');

const CDN_ORIGIN = 'https://cdn.simpictures.com';
const CDN_BUCKET = 'simpictures-cdn';
const IMAGE_FILES = { 'full.jpg': 'image/jpeg', 'small.webp': 'image/webp' };
const DOWNLOAD_CONCURRENCY = 6;

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '::1'];

type Role = (typeof userRoleEnum.enumValues)[number];
type PictureInsert = InferInsertModel<typeof pictures>;

// Roles other than email_verified are recorded as granted by the first admin.
type UsersData = {
  users: {
    username: string;
    email: string;
    password: string;
    quickBio: string;
    roles: Role[];
  }[];
};

// Escalation is derived from screenings (see escalatedCondition in the web
// app): either an explicit escalate or an accept and a reject on the same
// picture. A final reject fills the rejection message from its reasons.
// createdAt is left out on pictures still in the queue, they get the time of
// the run.
type ScreeningData = {
  createdAt?: string;
  screener: string;
  action: (typeof screenerActionEnum.enumValues)[number];
  reasons?: string[];
  customReason?: string;
  note?: string;
  final: boolean;
};

// Accepted pictures carry their original createdAt and acceptedAt. The others
// use queuedHoursAgo instead, so the queue stays recent on every run.
type PictureData = {
  previewUuid: string;
  image: string;
  storageVersion: number;
  createdAt?: string;
  acceptedAt?: string;
  queuedHoursAgo?: number;
  owner: string;
  status: (typeof pictureStatusEnum.enumValues)[number];
  screeningResponsible: string | null;
  highlightStatus: PictureInsert['highlightStatus'];
  license: string;
  screenings: ScreeningData[];
  category: PictureInsert['category'];
  subcategory: PictureInsert['subcategory'];
  description: string;
  flightsim: string;
  aircraft: AddonRef | null;
  aircraftString: string | null;
  aircraftRegistration: string | null;
  airline: string | null;
  airlineString: string | null;
  callsign: string | null;
  flightNumber: string | null;
  locationAirport: string | null;
  departureAirport: string | null;
  arrivalAirport: string | null;
  locationString: string | null;
  flightTime: number | null;
  flightDistance: number | null;
  addons: AddonRef[];
  aspectRatio: string | null;
  accentColor: string;
  previewHash: string | null;
  watermark: PictureInsert['watermark'];
  histogram: PictureInsert['histogram'];
};

function readSeedJson<T>(file: string): T {
  return JSON.parse(readFileSync(path.join(SEED_DIR, file), 'utf8')) as T;
}

function findDuplicates(values: string[]) {
  return values.filter((value, i) => values.indexOf(value) !== i);
}

// Collects every broken reference so one run reports all of them.
function validate(
  usersData: UsersData,
  catalog: CatalogData,
  pictureData: PictureData[],
) {
  const errors: string[] = [];
  const check = (ok: boolean, message: string) => {
    if (!ok) errors.push(message);
  };

  const usernames = new Set(usersData.users.map(({ username }) => username));
  const developers = new Set(catalog.developers.map(({ name }) => name));
  const sims = new Set(catalog.flightsims.map(({ shortName }) => shortName));
  const addons = new Set(catalog.addons.map(addonKey));
  const aircraft = new Set(
    catalog.addons
      .filter(({ types }) => types.includes('aircraft'))
      .map(addonKey),
  );
  const airlines = new Set(catalog.airlines.map(({ name }) => name));

  const uniques: [string, string[]][] = [
    ['users.json: username', usersData.users.map(({ username }) => username)],
    ['users.json: e-mail', usersData.users.map(({ email }) => email)],
    ['catalog.json: developer', catalog.developers.map(({ name }) => name)],
    ['catalog.json: addon', catalog.addons.map(addonKey)],
    ['catalog.json: addon group', catalog.groups.map(({ name }) => name)],
    ['catalog.json: airline', catalog.airlines.map(({ name }) => name)],
    [
      'pictures.json: previewUuid',
      pictureData.map(({ previewUuid }) => previewUuid),
    ],
  ];
  for (const [label, values] of uniques) {
    for (const value of findDuplicates(values)) {
      errors.push(`${label} "${value}" is not unique`);
    }
  }

  for (const { username, roles } of usersData.users) {
    for (const role of roles) {
      check(
        (userRoleEnum.enumValues as readonly string[]).includes(role),
        `users.json: ${username} has unknown role "${role}"`,
      );
    }
  }

  for (const sim of catalog.flightsims) {
    check(
      developers.has(sim.developer),
      `catalog.json: flightsim ${sim.shortName} has unknown developer "${sim.developer}"`,
    );
  }
  const checkAddonRef = (ref: AddonRef, at: string) =>
    check(
      addons.has(addonKey(ref)),
      `${at} has unknown addon ${JSON.stringify(ref)}`,
    );
  const checkLinkSims = (links: { flightsim?: string }[] = [], at: string) => {
    for (const { flightsim } of links) {
      check(
        !flightsim || sims.has(flightsim),
        `${at} has a link to unknown flightsim "${flightsim}"`,
      );
    }
  };
  for (const entry of catalog.addons) {
    const at = `catalog.json: ${addonKey(entry)}`;
    check(entry.types.length > 0, `${at} has no types`);
    for (const { name } of [
      { name: entry.developer },
      ...(entry.otherDevelopers ?? []),
    ]) {
      check(developers.has(name), `${at} has unknown developer "${name}"`);
    }
    for (const { sim } of entry.flightsims.map(flightsimEntry)) {
      check(sims.has(sim), `${at} has unknown flightsim "${sim}"`);
    }
    for (const relation of entry.relations ?? []) {
      checkAddonRef(relation.addon, at);
    }
    checkLinkSims(entry.links, at);
  }
  for (const group of catalog.groups) {
    const at = `catalog.json: group ${group.name}`;
    for (const ref of group.addons) checkAddonRef(ref, at);
    checkLinkSims(group.links, at);
  }
  for (const entry of catalog.airlines) {
    const at = `catalog.json: ${entry.name}`;
    check(
      !entry.parent || airlines.has(entry.parent),
      `${at} has unknown parent airline "${entry.parent}"`,
    );
    for (const relation of entry.relations ?? []) {
      check(
        airlines.has(relation.airline),
        `${at} has a relation to unknown airline "${relation.airline}"`,
      );
    }
    for (const codes of [entry.designators, entry.iataCodes]) {
      check(
        (codes ?? []).filter(({ primary }) => primary).length <= 1,
        `${at} has more than one primary code of a kind`,
      );
    }
  }

  for (const picture of pictureData) {
    const at = `pictures.json: ${picture.previewUuid}`;
    check(
      (picture.createdAt === undefined) !==
        (picture.queuedHoursAgo === undefined),
      `${at} needs exactly one of createdAt and queuedHoursAgo`,
    );
    check(
      picture.acceptedAt === undefined || picture.status === 'accepted',
      `${at} has acceptedAt but is not accepted`,
    );
    check(
      (pictureStatusEnum.enumValues as readonly string[]).includes(
        picture.status,
      ),
      `${at} has unknown status "${picture.status}"`,
    );
    for (const username of [
      picture.owner,
      picture.screeningResponsible,
      ...picture.screenings.map(({ screener }) => screener),
    ]) {
      check(
        username === null || usernames.has(username),
        `${at} references unknown user "${username}"`,
      );
    }
    check(
      sims.has(picture.flightsim),
      `${at} has unknown flightsim "${picture.flightsim}"`,
    );
    check(
      !picture.aircraft || aircraft.has(addonKey(picture.aircraft)),
      `${at} has unknown aircraft ${JSON.stringify(picture.aircraft)}`,
    );
    check(
      !picture.airline || airlines.has(picture.airline),
      `${at} has unknown airline "${picture.airline}"`,
    );
    for (const addon of picture.addons) checkAddonRef(addon, at);
  }

  if (errors.length > 0) {
    throw new Error(`Invalid seed data:\n  ${errors.join('\n  ')}`);
  }
}

async function mirrorImages(pictureData: PictureData[]) {
  const s3 = new S3Client({
    region: 'eu-north-1',
    endpoint: process.env.AWS_ENDPOINT_URL ?? 'http://localhost:4566',
    forcePathStyle: true,
    credentials: { accessKeyId: 'test', secretAccessKey: 'test' },
  });

  const keys = pictureData.flatMap((picture) =>
    Object.keys(IMAGE_FILES).map(
      (file) => `pictures/v${picture.storageVersion}/${picture.image}/${file}`,
    ),
  );

  let next = 0;
  let downloaded = 0;

  async function worker() {
    while (next < keys.length) {
      const key = keys[next++];
      const cachePath = path.join(IMAGE_CACHE_DIR, key);

      if (!existsSync(cachePath)) {
        const res = await fetch(`${CDN_ORIGIN}/${key}`);
        if (!res.ok) throw new Error(`GET ${CDN_ORIGIN}/${key}: ${res.status}`);
        mkdirSync(path.dirname(cachePath), { recursive: true });
        writeFileSync(cachePath, Buffer.from(await res.arrayBuffer()));
        downloaded++;
      }

      const file = path.basename(key) as keyof typeof IMAGE_FILES;
      await s3.send(
        new PutObjectCommand({
          Bucket: CDN_BUCKET,
          Key: key,
          Body: readFileSync(cachePath),
          ContentType: IMAGE_FILES[file],
        }),
      );
    }
  }

  await Promise.all(Array.from({ length: DOWNLOAD_CONCURRENCY }, worker));
  console.log(
    `Mirrored ${keys.length} images to ${CDN_BUCKET} (${downloaded} downloaded, ${keys.length - downloaded} cached).`,
  );
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL not set in .env');
  }
  const { hostname } = new URL(process.env.DATABASE_URL);
  if (!LOCAL_HOSTS.includes(hostname)) {
    throw new Error(`Refusing to seed non-local database at ${hostname}.`);
  }

  const usersData = readSeedJson<UsersData>('users.json');
  const catalogData = loadCatalog();
  const pictureData = readSeedJson<PictureData[]>('pictures.json');
  validate(usersData, catalogData, pictureData);

  await mirrorImages(pictureData);

  const db = createDb(process.env.DATABASE_URL);
  const passwordHashes = await Promise.all(
    usersData.users.map(({ password }) => bcrypt.hash(password, 13)),
  );

  await db.transaction(async (tx) => {
    await tx.delete(users).where(
      or(
        inArray(
          users.email,
          usersData.users.map(({ email }) => email),
        ),
        inArray(
          users.username,
          usersData.users.map(({ username }) => username),
        ),
      ),
    );

    const catalog = await seedCatalog(tx, catalogData);

    const insertedUsers = await tx
      .insert(users)
      .values(
        usersData.users.map(({ username, email, quickBio }, i) => ({
          username,
          password: passwordHashes[i],
          email,
          quickBio,
          bio: '',
          agree: true,
        })),
      )
      .returning({ id: users.id, username: users.username });
    const userIds = new Map(
      insertedUsers.map(({ id, username }) => [username, id]),
    );
    const userId = (username: string | null) =>
      username === null ? null : userIds.get(username)!;

    const admin = usersData.users.find(({ roles }) => roles.includes('admin'));
    await tx.insert(userRoles).values(
      usersData.users.flatMap(({ username, roles }) =>
        roles.map((role) => ({
          userId: userId(username)!,
          role,
          grantedBy:
            role === 'email_verified' || !admin ? null : userId(admin.username),
        })),
      ),
    );

    const idents = pictureData.flatMap((picture) =>
      [
        picture.locationAirport,
        picture.departureAirport,
        picture.arrivalAirport,
      ].filter((ident) => ident !== null),
    );
    const airportIds = new Map(
      (
        await tx
          .select({ id: airports.id, ident: airports.ident })
          .from(airports)
          .where(inArray(airports.ident, idents))
      ).map(({ id, ident }) => [ident, id]),
    );
    let nulledAirports = 0;
    const airportId = (ident: string | null) => {
      if (ident === null) return null;
      const id = airportIds.get(ident);
      if (id === undefined) nulledAirports++;
      return id ?? null;
    };

    const now = Date.now();
    const pictureValues: PictureInsert[] = pictureData.map((picture) => {
      const timestamp =
        picture.createdAt ??
        new Date(now - picture.queuedHoursAgo! * 3_600_000).toISOString();
      const rejectedBy = picture.screenings.find(
        (s) => s.final && s.action === 'reject',
      );

      return {
        previewUuid: picture.previewUuid,
        image: picture.image,
        storageVersion: picture.storageVersion,
        createdAt: timestamp,
        queuedAt: timestamp,
        acceptedAt:
          picture.status === 'accepted'
            ? (picture.acceptedAt ?? timestamp)
            : null,
        lastModified: timestamp,
        userId: userId(picture.owner)!,
        status: picture.status,
        screeningResponsible: userId(picture.screeningResponsible),
        screeningMessage: rejectedBy
          ? buildRejectionLines(rejectedBy.reasons ?? [], [
              rejectedBy.customReason,
            ]).join('\n')
          : null,
        highlightStatus: picture.highlightStatus,
        inappropriateDetected: false,
        license: picture.license,
        category: picture.category,
        subcategory: picture.subcategory,
        description: picture.description,
        flightsimId: catalog.flightsimIds.get(picture.flightsim)!,
        aircraftAddonId: picture.aircraft
          ? catalog.addonIds.get(addonKey(picture.aircraft))!
          : null,
        aircraftString: picture.aircraftString,
        aircraftRegistration: picture.aircraftRegistration,
        airlineId: picture.airline
          ? catalog.airlineIds.get(picture.airline)!
          : null,
        airlineString: picture.airlineString,
        callsign: picture.callsign,
        flightNumber: picture.flightNumber,
        locationAirportId: airportId(picture.locationAirport),
        departureAirportId: airportId(picture.departureAirport),
        arrivalAirportId: airportId(picture.arrivalAirport),
        locationString: picture.locationString,
        flightTime: picture.flightTime,
        flightDistance: picture.flightDistance,
        aspectRatio: picture.aspectRatio,
        accentColor: picture.accentColor,
        previewHash: picture.previewHash,
        watermark: picture.watermark,
        histogram: picture.histogram,
      };
    });

    const insertedPictures = await tx
      .insert(pictures)
      .values(pictureValues)
      .returning({ id: pictures.id, previewUuid: pictures.previewUuid });
    const pictureIds = new Map(
      insertedPictures.map(({ id, previewUuid }) => [previewUuid, id]),
    );

    const screenings = pictureData.flatMap((picture) =>
      picture.screenings.map((s) => ({
        pictureId: pictureIds.get(picture.previewUuid)!,
        createdAt: s.createdAt,
        screenerId: userId(s.screener),
        action: s.action,
        reasons: s.reasons ?? null,
        customReason: s.customReason ?? null,
        note: s.note ?? '',
        final: s.final,
      })),
    );
    if (screenings.length > 0) {
      await tx.insert(pictureScreenings).values(screenings);
    }

    const addonRelations = pictureData.flatMap((picture) =>
      picture.addons.map((addon) => ({
        pictureId: pictureIds.get(picture.previewUuid)!,
        addonId: catalog.addonIds.get(addonKey(addon))!,
      })),
    );
    if (addonRelations.length > 0) {
      await tx.insert(addonsPicturesRelations).values(addonRelations);
    }

    for (const { username } of usersData.users) {
      const owned = pictureData.filter(({ owner }) => owner === username);
      await tx
        .update(users)
        .set({
          acceptedPhotosCount: owned.filter(
            ({ status }) => status === 'accepted',
          ).length,
          rejectedPhotosCount: owned.filter(
            ({ status }) => status === 'rejected',
          ).length,
        })
        .where(eq(users.id, userId(username)!));
    }

    const notAccepted = pictureData.filter(
      ({ status }) => status !== 'accepted',
    ).length;
    console.log(
      `Seeded ${usersData.users.length} users and ${insertedPictures.length} pictures (${notAccepted} not accepted).`,
    );
    console.log(`  ${addonRelations.length} addon links.`);
    if (nulledAirports > 0) {
      console.log(
        `  ${nulledAirports} airport references missing locally, nulled. Run the airports:* scripts first.`,
      );
    }
  });

  console.log('Sign in with:');
  for (const { username, password } of usersData.users) {
    console.log(`  ${username}, password "${password}"`);
  }
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
