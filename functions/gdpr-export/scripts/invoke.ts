import { handler } from '../src/index';

// Helper invoke function for local use:
//   pnpm --filter @simpictures/gdpr-export invoke -- --request-id <uuid>

const args = process.argv.slice(2);

function arg(name: string): string | undefined {
  const i = args.indexOf(`--${name}`);
  return i !== -1 ? args[i + 1] : undefined;
}

const requestId = arg('request-id');
if (!requestId) {
  console.error('Missing required argument: --request-id');
  process.exit(1);
}

console.log(`Invoking GDPR export handler for request ${requestId}`);
handler({
  request_id: requestId,
  environment: process.env.NODE_ENV ?? 'development',
})
  .then(() => console.log('Done'))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
