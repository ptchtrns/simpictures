import { handler } from '../src/index';
import type { S3Event } from 'aws-lambda';

// Usage:
//   pnpm --filter @simpictures/image-process invoke -- --key uploads/photo.jpg
//   alternatively
//   tsx --env-file .env scripts/invoke.ts --key uploads/photo.jpg
//
// The object in S3 must already have the required metadata set:
//   x-amz-meta-process: "true"
//   x-amz-meta-crop: {"area":{"x":0,"y":0,"width":100,"height":100},"ratio":"1:1"}

// process.argv is ['node', 'invoke.ts', ...actualArgs], so skip the first two entries
const args = process.argv.slice(2);

function arg(name: string): string | undefined {
  const i = args.indexOf(`--${name}`);
  return i !== -1 ? args[i + 1] : undefined;
}

const bucket = 'simpictures-uploads';
const key = arg('key');
if (!key) {
  console.error('Missing required argument: --key');
  process.exit(1);
}

const event: S3Event = {
  Records: [
    {
      s3: {
        bucket: { name: bucket, arn: '', ownerIdentity: { principalId: '' } },
        object: { key, size: 0, eTag: '', sequencer: '' },
        s3SchemaVersion: '1.0',
        configurationId: 'invoke-script',
      },
      eventVersion: '2.1',
      eventSource: 'aws:s3',
      awsRegion: process.env.AWS_REGION ?? 'eu-north-1',
      eventTime: new Date().toISOString(),
      eventName: 'ObjectCreated:Put',
      userIdentity: { principalId: '' },
      requestParameters: { sourceIPAddress: '' },
      responseElements: { 'x-amz-request-id': '', 'x-amz-id-2': '' },
    },
  ],
};

console.log(`Invoking handler for s3://${bucket}/${key}`);

handler(event, {} as any, (err) => {
  if (err) {
    console.error('Handler error:', err);
    process.exit(1);
  }
});
