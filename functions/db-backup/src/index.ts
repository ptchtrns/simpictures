import { spawn } from 'child_process';
import { createGzip } from 'zlib';
import { S3Client } from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';
import { SSMClient, GetParameterCommand } from '@aws-sdk/client-ssm';
import type { ScheduledEvent } from 'aws-lambda';

const s3 = new S3Client({});
const ssm = new SSMClient({});

async function getParam(name: string, withDecryption = false): Promise<string> {
  const res = await ssm.send(
    new GetParameterCommand({ Name: name, WithDecryption: withDecryption }),
  );
  const value = res.Parameter?.Value;
  if (!value) throw new Error(`SSM parameter not found: ${name}`);
  return value;
}

export const handler = async (_event: ScheduledEvent): Promise<void> => {
  const [databaseUrl, bucket] = await Promise.all([
    getParam('/simpictures/DATABASE_URL', true),
    getParam('/simpictures/DB_BACKUP_BUCKET'),
  ]);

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
