// Upserts DCS aircraft carriers into the airports table (type = "carrier").
// carriers.csv is the single source of truth; edit it directly to add or fix a
// carrier. Carrier ids use the 9900000+ band to stay clear of the OurAirports id
// space consumed by 01-airports-download.ts.
import 'dotenv/config';
import { readFileSync, existsSync } from 'fs';
import { parse } from 'csv-parse/sync';
import path from 'path';
import { fileURLToPath } from 'url';
import { sql, inArray } from 'drizzle-orm';
import { createDb } from '../src/index';
import { airports } from '../src/schema';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const CARRIERS_CSV = path.join(DATA_DIR, 'carriers.csv');

const ID_MIN = 9_900_000;
const ID_MAX = 9_999_999;
const REQUIRED_COLUMNS = [
  'id',
  'ident',
  'type',
  'name',
  'latitude_deg',
  'longitude_deg',
  'gps_code',
] as const;

type CsvRow = Record<string, string>;

function validate(rows: CsvRow[]) {
  const errors: string[] = [];

  if (rows.length === 0) {
    errors.push('carriers.csv has no rows.');
  } else {
    const missingColumns = REQUIRED_COLUMNS.filter((col) => !(col in rows[0]));
    if (missingColumns.length > 0) {
      errors.push(`Missing column(s): ${missingColumns.join(', ')}`);
    }
  }

  const seenIds = new Set<string>();
  const seenGpsCodes = new Set<string>();

  rows.forEach((row, i) => {
    const line = i + 2; // header + 1-based
    const id = Number(row.id);
    const lat = Number(row.latitude_deg);
    const lon = Number(row.longitude_deg);

    if (!Number.isInteger(id) || id < ID_MIN || id > ID_MAX) {
      errors.push(
        `Line ${line}: id "${row.id}" must be an integer in ${ID_MIN}-${ID_MAX}.`,
      );
    }
    if (seenIds.has(row.id))
      errors.push(`Line ${line}: duplicate id ${row.id}.`);
    seenIds.add(row.id);

    if (row.type !== 'carrier') {
      errors.push(`Line ${line}: type must be "carrier", got "${row.type}".`);
    }
    if (!row.name?.trim()) errors.push(`Line ${line}: name is empty.`);
    if (!row.ident?.trim()) errors.push(`Line ${line}: ident is empty.`);

    if (!row.gps_code?.trim()) {
      errors.push(`Line ${line}: gps_code is empty.`);
    } else if (seenGpsCodes.has(row.gps_code)) {
      errors.push(`Line ${line}: duplicate gps_code ${row.gps_code}.`);
    }
    seenGpsCodes.add(row.gps_code);

    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      errors.push(`Line ${line}: latitude_deg "${row.latitude_deg}" invalid.`);
    }
    if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
      errors.push(
        `Line ${line}: longitude_deg "${row.longitude_deg}" invalid.`,
      );
    }
  });

  if (errors.length > 0) {
    throw new Error(
      `carriers.csv failed validation:\n  ${errors.join('\n  ')}`,
    );
  }
}

function toRow(row: CsvRow) {
  return {
    id: Number(row.id),
    name: row.name,
    ident: row.ident,
    type: row.type || 'carrier',
    latitudeDeg: Number(row.latitude_deg),
    longitudeDeg: Number(row.longitude_deg),
    elevationFt: row.elevation_ft || null,
    continent: row.continent || null,
    isoCountry: row.iso_country || null,
    isoRegion: row.iso_region || null,
    municipality: row.municipality || null,
    scheduledService: row.scheduled_service === 'yes',
    gpsCode: row.gps_code || null,
    iataCode: row.iata_code || null,
    localCode: row.local_code || null,
    homeLink: row.home_link || null,
    wikipediaLink: row.wikipedia_link || null,
    keywords: row.keywords || null,
  };
}

async function main() {
  if (!existsSync(CARRIERS_CSV)) {
    throw new Error(`carriers.csv not found at ${CARRIERS_CSV}`);
  }

  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL not set in .env');
  }

  const raw = parse(readFileSync(CARRIERS_CSV, 'utf-8'), {
    columns: true,
    skip_empty_lines: true,
  }) as CsvRow[];

  validate(raw);
  const rows = raw.map(toRow);

  const db = createDb(process.env.DATABASE_URL);

  // Guard against an id in the carrier band already used by a real airport.
  const clashes = await db
    .select({ id: airports.id, name: airports.name, type: airports.type })
    .from(airports)
    .where(
      inArray(
        airports.id,
        rows.map((r) => r.id),
      ),
    );

  const foreign = clashes.filter((c) => c.type !== 'carrier');
  if (foreign.length > 0) {
    throw new Error(
      `id collision with non-carrier airport(s):\n  ${foreign
        .map((c) => `${c.id} ${c.name}`)
        .join('\n  ')}`,
    );
  }

  console.log(`Upserting ${rows.length} carriers...`);

  await db
    .insert(airports)
    .values(rows)
    .onConflictDoUpdate({
      target: airports.id,
      set: {
        name: sql`excluded.name`,
        ident: sql`excluded.ident`,
        type: sql`excluded.type`,
        latitudeDeg: sql`excluded.latitude_deg`,
        longitudeDeg: sql`excluded.longitude_deg`,
        elevationFt: sql`excluded.elevation_ft`,
        continent: sql`excluded.continent`,
        isoCountry: sql`excluded.iso_country`,
        isoRegion: sql`excluded.iso_region`,
        municipality: sql`excluded.municipality`,
        scheduledService: sql`excluded.scheduled_service`,
        gpsCode: sql`excluded.gps_code`,
        iataCode: sql`excluded.iata_code`,
        localCode: sql`excluded.local_code`,
        homeLink: sql`excluded.home_link`,
        wikipediaLink: sql`excluded.wikipedia_link`,
        keywords: sql`excluded.keywords`,
      },
    });

  console.log('Done.');
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
