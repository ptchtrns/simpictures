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
  ingestKey: string;
  databaseUrl: string;
  baseUrlDev: string;
  baseUrlProd: string;
  baseUrlStaging: string;
}

export function getBaseApiUrl(environment: string, config: Config): string {
  const base =
    environment === 'production'
      ? config.baseUrlProd
      : environment === 'staging'
        ? config.baseUrlStaging
        : config.baseUrlDev;
  return `${base}/api/v1`;
}

let cached: Config | undefined;

async function resolve(
  envKey: string,
  ssmName: string,
  withDecryption = false,
): Promise<string> {
  if (process.env[envKey]) return process.env[envKey]!;
  return getParam(ssmName, withDecryption);
}

export async function getConfig(): Promise<Config> {
  if (cached) return cached;
  const [ingestKey, databaseUrl, baseUrlDev, baseUrlProd, baseUrlStaging] =
    await Promise.all([
      resolve('INGEST_KEY', '/simpictures/IMAGE_PROCESS_INGEST_KEY', true),
      resolve('DATABASE_URL', '/simpictures/DATABASE_URL', true),
      process.env.WEBSITE_BASE_URL!,
      getParam('/simpictures/WEBSITE_BASE_URL_PROD'),
      getParam('/simpictures/WEBSITE_BASE_URL_STAGING'),
    ]);
  cached = {
    ingestKey,
    databaseUrl,
    baseUrlDev,
    baseUrlProd,
    baseUrlStaging,
  };
  return cached;
}
