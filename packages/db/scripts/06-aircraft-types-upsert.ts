// Upserts the FAA aircraft type data parsed by 05-aircraft-types-parse.ts.
// Manufacturers are matched by name and types by designator, so ids stay
// stable across runs. Designators missing from the latest order are marked
// withdrawn instead of deleted. Full names and models are synced: new rows are
// inserted and rows no longer in the order are deleted.
import 'dotenv/config';
import { readFileSync, existsSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { and, inArray, isNull, notInArray, sql } from 'drizzle-orm';
import { createDb } from '../src/index';
import {
  aircraftTypeManufacturerNames,
  aircraftTypeManufacturers,
  aircraftTypeModels,
  aircraftTypes,
} from '../src/schema';
import type { AircraftType, Manufacturer } from './05-aircraft-types-parse';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const TYPES_JSON = path.join(DATA_DIR, 'aircraft-types.json');
const MANUFACTURERS_JSON = path.join(DATA_DIR, 'aircraft-manufacturers.json');
const BATCH_SIZE = 1000;

type Tx = Parameters<
  Parameters<ReturnType<typeof createDb>['transaction']>[0]
>[0];

function batches<T>(rows: T[]) {
  const result: T[][] = [];
  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    result.push(rows.slice(i, i + BATCH_SIZE));
  }
  return result;
}

function readJson<T>(file: string): T {
  if (!existsSync(file)) {
    throw new Error(
      `${path.basename(file)} not found. Run 05-aircraft-types-parse.ts first.`,
    );
  }
  return JSON.parse(readFileSync(file, 'utf-8')) as T;
}

function validate(types: AircraftType[]) {
  const errors: string[] = [];
  const seen = new Set<string>();

  for (const type of types) {
    if (!/^[A-Z0-9]{2,4}$/.test(type.designator)) {
      errors.push(`Invalid designator "${type.designator}".`);
    }
    if (seen.has(type.designator)) {
      errors.push(`Duplicate designator ${type.designator}.`);
    }
    seen.add(type.designator);

    if (type.models.length === 0) {
      errors.push(`${type.designator}: no models.`);
    }
    for (const model of type.models) {
      if (!model.manufacturer) {
        errors.push(
          `${type.designator}: model "${model.model}" has no manufacturer.`,
        );
      }
    }
  }

  if (errors.length > 0) {
    throw new Error(
      `aircraft-types.json failed validation:\n  ${errors.join('\n  ')}`,
    );
  }
}

async function upsertManufacturers(tx: Tx, manufacturers: Manufacturer[]) {
  const ids = new Map<string, number>();

  for (const batch of batches(manufacturers)) {
    // No-op update so existing rows are returned too.
    const rows = await tx
      .insert(aircraftTypeManufacturers)
      .values(batch.map((m) => ({ name: m.name })))
      .onConflictDoUpdate({
        target: aircraftTypeManufacturers.name,
        set: { name: sql`excluded.name` },
      })
      .returning({
        id: aircraftTypeManufacturers.id,
        name: aircraftTypeManufacturers.name,
      });
    rows.forEach((r) => ids.set(r.name, r.id));
  }

  return ids;
}

async function syncManufacturerNames(
  tx: Tx,
  manufacturers: Manufacturer[],
  manufacturerIds: Map<string, number>,
) {
  const rows = manufacturers.flatMap((m) =>
    m.fullNames.map((f) => ({
      aircraftTypeManufacturerId: manufacturerIds.get(m.name)!,
      name: f.name,
      country: f.country,
    })),
  );
  const key = (r: { aircraftTypeManufacturerId: number; name: string }) =>
    `${r.aircraftTypeManufacturerId}\n${r.name}`;
  const keep = new Set(rows.map(key));

  const existing = await tx
    .select({
      id: aircraftTypeManufacturerNames.id,
      aircraftTypeManufacturerId:
        aircraftTypeManufacturerNames.aircraftTypeManufacturerId,
      name: aircraftTypeManufacturerNames.name,
    })
    .from(aircraftTypeManufacturerNames);
  const staleIds = existing.filter((r) => !keep.has(key(r))).map((r) => r.id);

  for (const batch of batches(staleIds)) {
    await tx
      .delete(aircraftTypeManufacturerNames)
      .where(inArray(aircraftTypeManufacturerNames.id, batch));
  }

  for (const batch of batches(rows)) {
    await tx
      .insert(aircraftTypeManufacturerNames)
      .values(batch)
      .onConflictDoUpdate({
        target: [
          aircraftTypeManufacturerNames.aircraftTypeManufacturerId,
          aircraftTypeManufacturerNames.name,
        ],
        set: { country: sql`excluded.country` },
      });
  }

  return { count: rows.length, deleted: staleIds.length };
}

async function upsertTypes(tx: Tx, types: AircraftType[]) {
  const ids = new Map<string, number>();

  for (const batch of batches(types)) {
    const rows = await tx
      .insert(aircraftTypes)
      .values(
        batch.map(({ models: _models, ...type }) => ({
          ...type,
          withdrawnAt: null,
        })),
      )
      .onConflictDoUpdate({
        target: aircraftTypes.designator,
        set: {
          withdrawnAt: sql`excluded.withdrawn_at`,
          singlePilotMilitaryJet: sql`excluded.single_pilot_military_jet`,
          class: sql`excluded.class`,
          fixedWingType: sql`excluded.fixed_wing_type`,
          engineCount: sql`excluded.engine_count`,
          enginesCoupled: sql`excluded.engines_coupled`,
          engineType: sql`excluded.engine_type`,
          weightClass: sql`excluded.weight_class`,
          weightClassPlus: sql`excluded.weight_class_plus`,
          wtc: sql`excluded.wtc`,
          cwt: sql`excluded.cwt`,
          srs: sql`excluded.srs`,
          lahso: sql`excluded.lahso`,
        },
      })
      .returning({
        id: aircraftTypes.id,
        designator: aircraftTypes.designator,
      });
    rows.forEach((r) => ids.set(r.designator, r.id));
  }

  const withdrawn = await tx
    .update(aircraftTypes)
    .set({ withdrawnAt: sql`now()` })
    .where(
      and(
        isNull(aircraftTypes.withdrawnAt),
        notInArray(
          aircraftTypes.designator,
          types.map((t) => t.designator),
        ),
      ),
    )
    .returning({ designator: aircraftTypes.designator });

  return { ids, withdrawn: withdrawn.map((r) => r.designator) };
}

// Models of withdrawn types are left as they were.
async function syncModels(
  tx: Tx,
  types: AircraftType[],
  typeIds: Map<string, number>,
  manufacturerIds: Map<string, number>,
) {
  const rows = types.flatMap((t) =>
    t.models.map((m) => ({
      aircraftTypeId: typeIds.get(t.designator)!,
      aircraftTypeManufacturerId: manufacturerIds.get(m.manufacturer!)!,
      model: m.model,
    })),
  );
  const key = (r: {
    aircraftTypeId: number;
    aircraftTypeManufacturerId: number;
    model: string;
  }) => `${r.aircraftTypeId}\n${r.aircraftTypeManufacturerId}\n${r.model}`;
  const keep = new Set(rows.map(key));

  const existing = await tx
    .select({
      id: aircraftTypeModels.id,
      aircraftTypeId: aircraftTypeModels.aircraftTypeId,
      aircraftTypeManufacturerId: aircraftTypeModels.aircraftTypeManufacturerId,
      model: aircraftTypeModels.model,
    })
    .from(aircraftTypeModels)
    .where(inArray(aircraftTypeModels.aircraftTypeId, [...typeIds.values()]));
  const existingKeys = new Set(existing.map(key));
  const staleIds = existing.filter((r) => !keep.has(key(r))).map((r) => r.id);
  const newRows = rows.filter((r) => !existingKeys.has(key(r)));

  for (const batch of batches(staleIds)) {
    await tx
      .delete(aircraftTypeModels)
      .where(inArray(aircraftTypeModels.id, batch));
  }

  for (const batch of batches(newRows)) {
    await tx.insert(aircraftTypeModels).values(batch);
  }

  return {
    count: rows.length,
    inserted: newRows.length,
    deleted: staleIds.length,
  };
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL not set in .env');
  }

  const types = readJson<AircraftType[]>(TYPES_JSON);
  const manufacturers = readJson<Manufacturer[]>(MANUFACTURERS_JSON);
  validate(types);

  // Appendix A names a few manufacturers that Appendix D does not list.
  const known = new Set(manufacturers.map((m) => m.name));
  const missing = [
    ...new Set(types.flatMap((t) => t.models.map((m) => m.manufacturer!))),
  ].filter((name) => !known.has(name));
  if (missing.length > 0) {
    console.log(
      `Adding ${missing.length} manufacturer(s) missing from Appendix D: ${missing.join(', ')}`,
    );
    manufacturers.push(
      ...missing.map((name) => ({ name, fullNames: [], seeAlso: [] })),
    );
  }

  const db = createDb(process.env.DATABASE_URL);

  await db.transaction(async (tx) => {
    console.log(`Upserting ${manufacturers.length} manufacturers...`);
    const manufacturerIds = await upsertManufacturers(tx, manufacturers);

    const names = await syncManufacturerNames(
      tx,
      manufacturers,
      manufacturerIds,
    );
    console.log(
      `Synced ${names.count} manufacturer full names (${names.deleted} deleted).`,
    );

    console.log(`Upserting ${types.length} aircraft types...`);
    const { ids: typeIds, withdrawn } = await upsertTypes(tx, types);
    if (withdrawn.length > 0) {
      console.log(
        `Withdrew ${withdrawn.length} type(s) no longer in the order: ${withdrawn.join(', ')}`,
      );
    }

    const models = await syncModels(tx, types, typeIds, manufacturerIds);
    console.log(
      `Synced ${models.count} models (${models.inserted} inserted, ${models.deleted} deleted).`,
    );
  });

  console.log('Done.');
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
