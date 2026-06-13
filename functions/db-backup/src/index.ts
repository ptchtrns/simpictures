import { spawn } from 'child_process';
import { createGzip } from 'zlib';
import { S3Client } from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';
import type { ScheduledEvent } from 'aws-lambda';

const s3 = new S3Client({});

export const handler = async (_event: ScheduledEvent): Promise<void> => {
  const databaseUrl = process.env.DATABASE_URL;
  const bucket = process.env.S3_BUCKET;

  if (!databaseUrl) throw new Error('DATABASE_URL not set');
  if (!bucket) throw new Error('S3_BUCKET not set');

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const key = `db-backup-${timestamp}.sql.gz`;

  console.log(`Starting backup → s3://${bucket}/${key}`);

  const pgDump = spawn('pg_dump', ['--no-password', databaseUrl], {
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  pgDump.stderr.on('data', (data: Buffer) => {
    console.error('pg_dump:', data.toString().trim());
  });

  const exitCodePromise = new Promise<number>((resolve, reject) => {
    pgDump.on('error', (err) =>
      reject(new Error(`Failed to spawn pg_dump: ${err.message}`)),
    );
    pgDump.on('close', resolve);
  });

  const gzip = createGzip();
  pgDump.stdout.pipe(gzip);

  const upload = new Upload({
    client: s3,
    params: {
      Bucket: bucket,
      Key: key,
      Body: gzip,
      ContentType: 'application/gzip',
    },
  });

  const [exitCode] = await Promise.all([exitCodePromise, upload.done()]);

  if (exitCode !== 0) {
    throw new Error(`pg_dump exited with code ${exitCode}`);
  }

  console.log(`Backup complete: s3://${bucket}/${key}`);
};
