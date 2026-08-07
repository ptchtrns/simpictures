import { createWriteStream } from 'fs';
import { pipeline } from 'stream/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { Readable } from 'stream';

const CSV_URL =
  'https://davidmegginson.github.io/ourairports-data/airports.csv';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT = path.join(__dirname, 'data', 'airports-original.csv');

async function main() {
  const res = await fetch(CSV_URL);

  if (!res.ok) {
    throw new Error(`Failed to download: ${res.status} ${res.statusText}`);
  }

  await pipeline(Readable.fromWeb(res.body as any), createWriteStream(OUTPUT));

  console.log(`Downloaded airports-original.csv → ${OUTPUT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
