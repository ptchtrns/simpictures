import { handler } from '../src/index';
import type { S3Event } from 'aws-lambda';
import type { CropArea } from '../src/types';
import type { RatioString } from '@simpictures/shared';

// Usage:
//   tsx --env-file .env scripts/invoke.ts --ratio 16/9 --x 0 --y 0 --width 400 --height 225
//   tsx --env-file .env scripts/invoke.ts --key uploads/photo.jpg --ratio 3/2 --x 10 --y 20 --width 600 --height 400
//
// .env:
//   INVOKE_KEY=uploads/user123/photo.jpg
//   INVOKE_RATIO=16/9
//   INVOKE_X=0
//   INVOKE_Y=0
//   INVOKE_WIDTH=400
//   INVOKE_HEIGHT=225
//   UPLOADS_BUCKET=simpictures-uploads

const args = process.argv.slice(2);

function arg(name: string): string | undefined {
  const i = args.indexOf(`--${name}`);
  return i !== -1 ? args[i + 1] : undefined;
}

function require(name: string, envVar: string): string {
  const value = arg(name) ?? process.env[envVar];
  if (!value) {
    console.error(`Missing required argument: --${name} or ${envVar} env var`);
    process.exit(1);
  }
  return value;
}

const bucket = arg('bucket') ?? process.env.UPLOADS_BUCKET ?? 'simpictures-uploads';
const key = require('key', 'INVOKE_KEY');
const ratio = require('ratio', 'INVOKE_RATIO') as RatioString;
const area: CropArea = {
  x: Number(require('x', 'INVOKE_X')),
  y: Number(require('y', 'INVOKE_Y')),
  width: Number(require('width', 'INVOKE_WIDTH')),
  height: Number(require('height', 'INVOKE_HEIGHT')),
};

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
      awsRegion: process.env.AWS_REGION ?? 'us-east-1',
      eventTime: new Date().toISOString(),
      eventName: 'ObjectCreated:Put',
      userIdentity: { principalId: '' },
      requestParameters: { sourceIPAddress: '' },
      responseElements: { 'x-amz-request-id': '', 'x-amz-id-2': '' },
    },
  ],
};

// Inject crop metadata the same way the S3 upload would
// The handler reads these from getResult.Metadata — but since we control
// the object, we patch the env so the handler can be tested end-to-end.
// Alternatively: upload the file to S3 with this metadata before invoking.
console.log('Invoking with:');
console.log(`  bucket : ${bucket}`);
console.log(`  key    : ${key}`);
console.log(`  ratio  : ${ratio}`);
console.log(`  area   : x=${area.x} y=${area.y} w=${area.width} h=${area.height}`);
console.log('');
console.log('NOTE: The S3 object must already exist with metadata:');
console.log(`  x-amz-meta-process: "true"`);
console.log(`  x-amz-meta-crop: ${JSON.stringify({ area, ratio })}`);
console.log('');

handler(event, {} as any, (err) => {
  if (err) {
    console.error('Handler error:', err);
    process.exit(1);
  }
});