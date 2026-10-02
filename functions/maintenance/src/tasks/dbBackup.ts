import { spawn } from 'child_process';
import { createGzip } from 'zlib';
import { Upload } from '@aws-sdk/lib-storage';
import { s3 } from '../s3';
import type { Task } from '../types';

/*
 * Streams a gzipped pg_dump to the backup bucket. pg_dump comes from the
 * postgresql16 package in the image, so this only runs in Lambda or where
 * the host has pg_dump. Old dumps are expired by the bucket's lifecycle rule.
 */
export const backupDatabase: Task = async ({ config }) => {
  const bucket = config.dbBackupBucket;
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const key = `db-backup-${timestamp}.sql.gz`;

  console.log(`Starting backup to s3://${bucket}/${key}`);

  const pgDump = spawn('pg_dump', ['--no-password', config.databaseUrl], {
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
