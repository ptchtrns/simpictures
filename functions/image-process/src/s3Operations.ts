import {
  DeleteObjectCommand,
  GetObjectCommand,
  GetObjectCommandOutput,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';

// AWS_ENDPOINT_URL is set only when running against a local emulator, which
// needs path-style addressing.
const s3 = new S3Client({
  region: process.env.AWS_REGION ?? 'us-east-1',
  ...(process.env.AWS_ENDPOINT_URL
    ? { endpoint: process.env.AWS_ENDPOINT_URL, forcePathStyle: true }
    : {}),
});

export async function s3Upload(
  bucket: string,
  key: string,
  body: Buffer,
  contentType: string,
  metadata?: Record<string, string>,
): Promise<void> {
  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
      Metadata: metadata,
    }),
  );
}

export async function s3Delete(bucket: string, key: string): Promise<void> {
  await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

export async function s3Get(
  bucket: string,
  key: string,
): Promise<{ buffer: Buffer; s3Object: GetObjectCommandOutput }> {
  const s3Object = await s3.send(
    new GetObjectCommand({ Bucket: bucket, Key: key }),
  );
  if (!s3Object.Body) {
    throw new Error(`Empty body for s3://${bucket}/${key}`);
  }
  const buffer = Buffer.from(await s3Object.Body.transformToByteArray());
  return { buffer, s3Object };
}
