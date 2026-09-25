// Seeds a local database for development: four users covering the roles
// (admin, screener, two members) and the pictures in pictures.json, trimmed
// from a production export, spread across them in every screening state. Images are
// mirrored from the production CDN into the MiniStack cdn bucket and cached
// under data/seed-images, so re-runs do not download again.
//
// Re-runnable: seed users are matched by e-mail domain and deleted first, which
// cascades to their pictures, screenings and roles.
//
// Flightsims, aircraft, addons and airlines come from dev-seed-catalog.ts and
// are assigned at random, keeping aircraft and addons to ones available in the
// picture's flightsim. Airlines follow the callsign prefix. Pictures with
// uploader-typed aircraft or airline keep the custom string instead. Airport
// IDs are OurAirports IDs, kept when the airport exists locally, else nulled.
import 'dotenv/config';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { eq, like, type InferInsertModel } from 'drizzle-orm';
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
} from '../src/schema';
// From source: the package entry points at dist, which needs a build first.
import { buildRejectionLines } from '../../shared/src/rejectionReasons';
import { seedCatalog } from './dev-seed-catalog';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PICTURES_JSON = path.join(__dirname, 'data', 'pictures.json');
const IMAGE_CACHE_DIR = path.join(__dirname, 'data', 'seed-images');

const CDN_ORIGIN = 'https://cdn.simpictures.com';
const CDN_BUCKET = 'simpictures-cdn';
const IMAGE_FILES = { 'full.jpg': 'image/jpeg', 'small.webp': 'image/webp' };
const DOWNLOAD_CONCURRENCY = 6;

const LICENSE = 'CC BY-ND 4.0';
const EMAIL_DOMAIN = 'seed.simpictures.local';
const PASSWORD = 'simpictures';
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '::1'];

type Role = (typeof userRoleEnum.enumValues)[number];
type UserKey = 'admin' | 'screener' | 'pilot' | 'spotter';

const USERS: { key: UserKey; username: string; roles: Role[] }[] = [
  {
    key: 'admin',
    username: 'SeedAdmin',
    roles: ['email_verified', 'screener', 'admin'],
  },
  {
    key: 'screener',
    username: 'SeedScreener',
    roles: ['email_verified', 'screener'],
  },
  {
    key: 'pilot',
    username: 'SeedPilot',
    roles: ['email_verified', 'patreon_supporter'],
  },
  { key: 'spotter', username: 'SeedSpotter', roles: ['email_verified'] },
];

// Only members submit the non-accepted pictures, so both staff accounts can
// screen every one of them.
const SUBMITTERS: UserKey[] = ['pilot', 'spotter'];

type Screening = {
  screener: UserKey;
  action: (typeof screenerActionEnum.enumValues)[number];
  reasons?: string[];
  customReason?: string;
  note?: string;
  final: boolean;
};

type State = {
  status: 'queued' | 'rejected';
  screenings: Screening[];
};

// Applied to the newest pictures, the rest stay accepted. Escalation is
// derived from screenings (see escalatedCondition in the web app): either an
// explicit escalate or an accept and a reject on the same picture.
const STATES: State[] = [
  { status: 'queued', screenings: [] },
  { status: 'queued', screenings: [] },
  { status: 'queued', screenings: [] },
  { status: 'queued', screenings: [] },
  {
    status: 'queued',
    screenings: [{ screener: 'screener', action: 'accept', final: false }],
  },
  {
    status: 'queued',
    screenings: [
      {
        screener: 'screener',
        action: 'escalate',
        note: 'Livery looks off for this registration, needs a second look.',
        final: false,
      },
    ],
  },
  {
    status: 'queued',
    screenings: [
      { screener: 'screener', action: 'accept', final: false },
      {
        screener: 'admin',
        action: 'reject',
        reasons: ['bad-leveling'],
        final: false,
      },
    ],
  },
  {
    status: 'rejected',
    screenings: [
      {
        screener: 'screener',
        action: 'reject',
        reasons: ['bad-leveling', 'blurry-soft'],
        final: true,
      },
    ],
  },
  {
    status: 'rejected',
    screenings: [
      {
        screener: 'screener',
        action: 'reject',
        reasons: ['inaccurate-metadata'],
        final: true,
      },
    ],
  },
  {
    status: 'rejected',
    screenings: [
      {
        screener: 'admin',
        action: 'reject',
        reasons: ['custom'],
        customReason: 'Heavy ghosting around the tail fin.',
        final: true,
      },
    ],
  },
];

// Accepted pictures, newest first. Ownership, catalog references and
// screening fields are filled in by the seed.
type PictureRow = Omit<InferInsertModel<typeof pictures>, 'userId'> & {
  image: string;
  storageVersion: number;
  previewUuid: string;
  createdAt: string;
};

// Deterministic, so re-runs hand the same pictures to the same users.
function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function mirrorImages(rows: PictureRow[]) {
  const s3 = new S3Client({
    region: 'eu-north-1',
    endpoint: process.env.AWS_ENDPOINT_URL ?? 'http://localhost:4566',
    forcePathStyle: true,
    credentials: { accessKeyId: 'test', secretAccessKey: 'test' },
  });

  const keys = rows.flatMap((row) =>
    Object.keys(IMAGE_FILES).map(
      (file) => `pictures/v${row.storageVersion}/${row.image}/${file}`,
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

  const pictureRows = JSON.parse(
    readFileSync(PICTURES_JSON, 'utf8'),
  ) as PictureRow[];

  // STATES land on the most recent uploads. Pictures with uploader-typed
  // aircraft or airline are left accepted: they would sit in the custom-fields
  // queue and block screening.
  const stateIndex = new Map(
    pictureRows
      .filter((row) => !row.aircraftString && !row.airlineString)
      .slice(0, STATES.length)
      .map((row, i) => [row, i]),
  );

  await mirrorImages(pictureRows);

  const db = createDb(process.env.DATABASE_URL);
  const password = await bcrypt.hash(PASSWORD, 13);
  const random = mulberry32(1);

  await db.transaction(async (tx) => {
    await tx.delete(users).where(like(users.email, `%@${EMAIL_DOMAIN}`));

    const catalog = await seedCatalog(tx);

    const insertedUsers = await tx
      .insert(users)
      .values(
        USERS.map(({ key, username }) => ({
          username,
          password,
          email: `${key}@${EMAIL_DOMAIN}`,
          quickBio: `Seeded ${key} account`,
          bio: '',
          agree: true,
        })),
      )
      .returning({ id: users.id, email: users.email });
    const userIds = Object.fromEntries(
      insertedUsers.map(({ id, email }) => [email.split('@')[0], id]),
    ) as Record<UserKey, number>;

    await tx.insert(userRoles).values(
      USERS.flatMap(({ key, roles }) =>
        roles.map((role) => ({
          userId: userIds[key],
          role,
          grantedBy: role === 'email_verified' ? null : userIds.admin,
        })),
      ),
    );

    const airportIds = new Set(
      (await tx.select({ id: airports.id }).from(airports)).map(({ id }) => id),
    );
    const airportColumns = [
      'locationAirportId',
      'departureAirportId',
      'arrivalAirportId',
    ] as const;
    let nulledAirports = 0;
    const pick = <T>(items: T[]) =>
      items.length > 0 ? items[Math.floor(random() * items.length)] : null;

    const now = Date.now();
    const pictureValues = pictureRows.map((row) => {
      const index = stateIndex.get(row);
      const state = index === undefined ? undefined : STATES[index];
      const owners = state ? SUBMITTERS : USERS.map(({ key }) => key);
      const owner = owners[Math.floor(random() * owners.length)];

      const values: InferInsertModel<typeof pictures> = {
        ...row,
        userId: userIds[owner],
        status: 'accepted',
        queuedAt: row.createdAt,
        lastModified: row.createdAt,
        screeningResponsible: userIds.screener,
        inappropriateDetected: false,
        license: LICENSE,
      };

      for (const column of airportColumns) {
        const id = values[column];
        if (id != null && !airportIds.has(id)) {
          values[column] = null;
          nulledAirports++;
        }
      }

      const flightsimId = pick(catalog.flightsimIds)!;
      values.flightsimId = flightsimId;
      values.aircraftId = row.aircraftString
        ? null
        : (pick(
            catalog.aircraft.filter((a) =>
              a.flightsimIds.includes(flightsimId),
            ),
          )?.id ?? null);
      values.airlineId = row.airlineString
        ? null
        : (catalog.airlineIdByIcao.get(row.callsign?.slice(0, 3) ?? '') ??
          null);

      const simAddons = catalog.addons.filter((a) =>
        a.flightsimIds.includes(flightsimId),
      );
      const pictureAirports = airportColumns.map((column) => values[column]);
      const scenery = simAddons.filter((a) =>
        a.airportIds.some((id) => pictureAirports.includes(id)),
      );
      const utility =
        random() < 0.5
          ? pick(simAddons.filter((a) => a.airportIds.length === 0))
          : null;
      const addonIds = [...scenery, ...(utility ? [utility] : [])].map(
        (a) => a.id,
      );

      if (state) {
        // Staggered over the last hours so the queue has a visible order.
        const queuedAt = new Date(now - (index! + 1) * 3_600_000).toISOString();
        const rejectedBy = state.screenings.find(
          (s) => s.final && s.action === 'reject',
        );
        Object.assign(values, {
          status: state.status,
          createdAt: queuedAt,
          queuedAt,
          lastModified: queuedAt,
          screeningResponsible: rejectedBy
            ? userIds[rejectedBy.screener]
            : null,
          screeningMessage: rejectedBy
            ? buildRejectionLines(rejectedBy.reasons ?? [], [
                rejectedBy.customReason,
              ]).join('\n')
            : null,
          highlightStatus: null,
        });
      }

      return { owner, state, values, addonIds };
    });

    const insertedPictures = await tx
      .insert(pictures)
      .values(pictureValues.map(({ values }) => values))
      .returning({ id: pictures.id, previewUuid: pictures.previewUuid });
    const pictureIds = new Map(
      insertedPictures.map(({ id, previewUuid }) => [previewUuid, id]),
    );

    const screenings = pictureValues.flatMap(({ state, values }) =>
      (state?.screenings ?? []).map((s) => ({
        pictureId: pictureIds.get(values.previewUuid!)!,
        screenerId: userIds[s.screener],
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

    const addonRelations = pictureValues.flatMap(({ values, addonIds }) =>
      addonIds.map((addonId) => ({
        pictureId: pictureIds.get(values.previewUuid!)!,
        addonId,
      })),
    );
    if (addonRelations.length > 0) {
      await tx.insert(addonsPicturesRelations).values(addonRelations);
    }

    for (const { key } of USERS) {
      const owned = pictureValues.filter(({ owner }) => owner === key);
      await tx
        .update(users)
        .set({
          acceptedPhotosCount: owned.filter(({ state }) => !state).length,
          rejectedPhotosCount: owned.filter(
            ({ state }) => state?.status === 'rejected',
          ).length,
        })
        .where(eq(users.id, userIds[key]));
    }

    console.log(
      `Seeded ${USERS.length} users and ${insertedPictures.length} pictures (${stateIndex.size} not accepted).`,
    );
    console.log(`  ${addonRelations.length} addon links.`);
    if (nulledAirports > 0) {
      console.log(
        `  ${nulledAirports} airport references missing locally, nulled. Run the airports:* scripts first.`,
      );
    }
  });

  console.log(
    `Sign in as ${USERS.map(({ username }) => username).join(', ')} with password "${PASSWORD}".`,
  );
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
