import { handler } from '../src/index';

// Helper invoke function for local use:
//   pnpm --filter @simpictures/maintenance invoke -- --job hourly

const args = process.argv.slice(2);
const i = args.indexOf('--job');
const job = i !== -1 ? args[i + 1] : undefined;
if (!job) {
  console.error('Missing required argument: --job');
  process.exit(1);
}

console.log(`Invoking maintenance job ${job}`);
handler({ job })
  .then(() => console.log('Done'))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
