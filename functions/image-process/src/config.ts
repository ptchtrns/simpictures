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
  baseUrlDev: string;
  baseUrlProd: string;
  baseUrlStaging: string;
  cloudfrontDistributionId: string;
  applicationEnvironment: string;
}

export function getBaseApiUrl(environment: string, config: Config): string {
  const base =
    environment === 'prod'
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
  const [
    ingestKey,
    baseUrlDev,
    baseUrlProd,
    baseUrlStaging,
    cloudfrontDistributionId,
    applicationEnvironment,
  ] = await Promise.all([
    resolve('INGEST_KEY', '/simpictures/IMAGE_PROCESS_INGEST_KEY', true),
    process.env.WEBSITE_BASE_URL!,
    getParam('/simpictures/WEBSITE_BASE_URL_PROD'),
    getParam('/simpictures/WEBSITE_BASE_URL_STAGING'),
    resolve(
      'CLOUDFRONT_CDN_DISTRIBUTION_ID',
      '/simpictures/image-process/cloudfront-distribution-id',
    ),
    process.env.APPLICATION_ENVIRONMENT!,
  ]);
  cached = {
    ingestKey,
    baseUrlDev,
    baseUrlProd,
    baseUrlStaging,
    cloudfrontDistributionId,
    applicationEnvironment,
  };
  return cached;
}
