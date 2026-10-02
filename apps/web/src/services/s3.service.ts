import {
  DeleteObjectCommand,
  GetObjectCommand,
  GetObjectCommandOutput,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import 'server-only';
import { Readable } from 'stream';
import { getConfig } from '@/lib/config';
import { localS3Config } from '@/lib/awsLocal';

export function getS3Client(): S3Client {
  const [configError, config] = getConfig();
  if (configError)
    throw new Error('AWS environment variables not properly configured');

  return new S3Client({
    region: config.AWS_REGION,
    credentials: {
      accessKeyId: config.AWS_ACCESS_KEY_ID,
      secretAccessKey: config.AWS_SECRET_ACCESS_KEY,
    },
    ...localS3Config(),
  });
}

export async function s3Upload(
  bucket: string,
  key: string,
  body: Buffer,
  contentType: string,
) {
  const client = getS3Client();
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );
}

export async function s3Delete(bucket: string, key: string) {
  const client = getS3Client();
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

export async function s3Get(
  bucket: string,
  key: string,
): Promise<{ buffer: Buffer; s3Object: GetObjectCommandOutput }> {
  const client = getS3Client();
  const object = await client.send(
    new GetObjectCommand({ Bucket: bucket, Key: key }),
  );
  const chunks: Buffer[] = [];
  for await (const chunk of object.Body as Readable) chunks.push(chunk);
  return { buffer: Buffer.concat(chunks), s3Object: object };
}
