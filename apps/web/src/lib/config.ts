import 'server-only';

import { ok, err } from '@/lib/utils/result';
import {
  configSchema,
  INTEGRATIONS,
  isIntegrationConfigured,
  type Config,
  type IntegrationName,
} from './config.schema';

export { configSchema };
export type { Config, IntegrationName } from './config.schema';

export function getConfig() {
  const result = configSchema.safeParse(process.env);
  if (!result.success) return err({ reason: 'Config' } as const);
  return ok(result.data);
}

type IntegrationConfig<N extends IntegrationName> = {
  [K in (typeof INTEGRATIONS)[N]['keys'][number]]: string;
};

/*
 * Credentials of one integration, all present. Fails with 'Config' both when
 * the config is invalid and when the integration is not configured (allowed
 * only in development), so callers treat it like any missing config.
 */
export function getIntegration<N extends IntegrationName>(name: N) {
  const [configError, config] = getConfig();
  if (configError) return err({ reason: 'Config' } as const);
  if (!isIntegrationConfigured(config, name))
    return err({ reason: 'Config' } as const);

  const values = Object.fromEntries(
    INTEGRATIONS[name].keys.map((key) => [key, config[key as keyof Config]]),
  );
  return ok(values as IntegrationConfig<N>);
}
