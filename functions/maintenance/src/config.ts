import { SSMClient, GetParameterCommand } from '@aws-sdk/client-ssm';

const ssm = new SSMClient({});

async function getParam(name: string, withDecryption = false): Promise<string> {
  const res = await ssm.send(
    new GetParameterCommand({ Name: name, WithDecryption: withDecryption }),
  );
  const value = res.Parameter?.Value;
  if (!value) throw new Error(`SSM parameter not found: ${name}`);
  return value;
}

export interface Config {
  databaseUrl: string;
  dbBackupBucket: string;
}

let cached: Config | undefined;

export async function getConfig(): Promise<Config> {
  if (cached) return cached;
  const [databaseUrl, dbBackupBucket] = await Promise.all([
    process.env.DATABASE_URL ?? getParam('/simpictures/DATABASE_URL', true),
    getParam('/simpictures/DB_BACKUP_BUCKET'),
  ]);
  cached = { databaseUrl, dbBackupBucket };
  return cached;
}
