import { S3Client } from '@aws-sdk/client-s3';

// AWS_ENDPOINT_URL is set only when running against a local emulator, which
// needs path-style addressing.
export const s3 = new S3Client({
  ...(process.env.AWS_ENDPOINT_URL
    ? { endpoint: process.env.AWS_ENDPOINT_URL, forcePathStyle: true }
    : {}),
});
