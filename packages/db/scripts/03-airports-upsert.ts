import 'dotenv/config';
import { readFileSync, existsSync } from 'fs';
import { parse } from 'csv-parse/sync';
import path from 'path';
import { fileURLToPath } from 'url';
import { sql } from 'drizzle-orm';
import { createDb } from '../src/index';
import { airports } from '../src/schema';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const PATCHED_CSV = path.join(DATA_DIR, 'airports-patched.csv');
const ORIGINAL_CSV = path.join(DATA_DIR, 'airports-original.csv');
const BATCH_SIZE = 1000;

type CsvRow = Record<string, string>;

function toRow(row: CsvRow) {
  return {
    id: Number(row.id),
    name: row.name,
    ident: row.ident,
    type: row.type || null,
    latitudeDeg: Number(row.latitude_deg),
    longitudeDeg: Number(row.longitude_deg),
    elevationFt: row.elevation_ft || null,
    continent: row.continent || null,
    isoCountry: row.iso_country || null,
    isoRegion: row.iso_region || null,
    municipality: row.municipality || null,
    scheduledService:
      row.scheduled_service === 'yes'
        ? true
        : row.scheduled_service === 'no'
          ? false
          : null,
    gpsCode: row.gps_code || null,
    iataCode: row.iata_code || null,
    localCode: row.local_code || null,
    homeLink: row.home_link || null,
    wikipediaLink: row.wikipedia_link || null,
    keywords: row.keywords || null,
  };
}

async function main() {
  const csvPath = existsSync(PATCHED_CSV) ? PATCHED_CSV : ORIGINAL_CSV;

  if (!existsSync(csvPath)) {
    throw new Error(
      'No airports CSV found. Run 01-airports-download.ts first.',
    );
  }

  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL not set in .env');
  }

  console.log(`Reading ${path.basename(csvPath)}...`);

  const rows = (
    parse(readFileSync(csvPath, 'utf-8'), {
      columns: true,
      skip_empty_lines: true,
    }) as CsvRow[]
  ).map(toRow);

  console.log(
    `Upserting ${rows.length} airports in batches of ${BATCH_SIZE}...`,
  );

  const db = createDb(process.env.DATABASE_URL);

  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE);

    await db
      .insert(airports)
      .values(batch)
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

    process.stdout.write(
      `\r${Math.min(i + BATCH_SIZE, rows.length)}/${rows.length}`,
    );
  }

  console.log('\nDone.');
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
