import { readFileSync, writeFileSync, existsSync } from 'fs';
import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const AIRPORTS_CSV = path.join(DATA_DIR, 'airports-original.csv');
const PATCH_CSV = path.join(DATA_DIR, 'airports-patch.csv');
const OUTPUT_CSV = path.join(DATA_DIR, 'airports-patched.csv');

function main() {
  if (!existsSync(AIRPORTS_CSV)) {
    throw new Error(
      `airports.csv not found. Run 01-airports-download.ts first.`,
    );
  }

  if (!existsSync(PATCH_CSV)) {
    throw new Error(`airports-patch.csv not found at ${PATCH_CSV}`);
  }

  // Build patch map: { id -> { column -> value } }
  const patchRows = parse(readFileSync(PATCH_CSV, 'utf-8'), {
    columns: true,
    trim: true,
    skip_empty_lines: true,
  }) as { id: string; column: string; value: string }[];

  const patches = new Map<string, Record<string, string>>();
  for (const { id, column, value } of patchRows) {
    if (!patches.has(id)) patches.set(id, {});
    patches.get(id)![column] = value;
  }

  console.log(
    `Loaded patches for ${patches.size} airport(s) (${patchRows.length} field(s) total).`,
  );

  // Apply patches
  const airports = parse(readFileSync(AIRPORTS_CSV, 'utf-8'), {
    columns: true,
    skip_empty_lines: true,
  }) as Record<string, string>[];

  let patchCount = 0;
  const patched = airports.map((row) => {
    const rowPatches = patches.get(row.id);
    if (!rowPatches) return row;

    patchCount++;
    return { ...row, ...rowPatches };
  });

  const missingIds = [...patches.keys()].filter(
    (id) => !airports.some((r) => r.id === id),
  );

  if (missingIds.length > 0) {
    console.warn(
      `WARNING: ${missingIds.length} id(s) not found in airports-original.csv:`,
    );
    missingIds.forEach((id) => console.warn(`  - ${id}`));
  }

  writeFileSync(
    OUTPUT_CSV,
    stringify(patched, { header: true, quoted_string: true }),
  );

  console.log(`Patched ${patchCount} airport(s). Output → ${OUTPUT_CSV}`);
}

main();
