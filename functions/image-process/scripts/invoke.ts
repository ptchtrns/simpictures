import { handler } from '../src/index';
import type { S3Event } from 'aws-lambda';
import type { WatermarkVariant } from '@simpictures/shared';

// Helper invoke function for local use
// S3 ingest:
//   pnpm --filter @simpictures/image-process invoke -- --key pictures/v2/<uuid>.jpg
//
// Watermark:
//   pnpm --filter @simpictures/image-process invoke -- --watermark --image <uuid> --x 50 --y 80 --scale 30 --opacity 80 --variant white

const args = process.argv.slice(2);

function arg(name: string): string | undefined {
  const i = args.indexOf(`--${name}`);
  return i !== -1 ? args[i + 1] : undefined;
}

function argNum(name: string): number {
  const v = arg(name);
  if (v === undefined) {
    console.error(`Missing required argument: --${name}`);
    process.exit(1);
  }
  return Number(v);
}

if (args.includes('--watermark')) {
  const image = arg('image');
  if (!image) {
    console.error('Missing required argument: --image');
    process.exit(1);
  }
  const x = argNum('x');
  const y = argNum('y');
  const scale = argNum('scale');
  const opacity = argNum('opacity');
  const variant = (arg('variant') ?? 'white') as WatermarkVariant;

  console.log(`Invoking watermark handler for image ${image}`);
  handler({ image, x, y, scale, opacity, variant }).catch((err) => {
    console.error('Handler error:', err);
    process.exit(1);
  });
} else {
  const bucket = 'simpictures-uploads-dev';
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
  handler(event).catch((err) => {
    console.error('Handler error:', err);
    process.exit(1);
  });
}
