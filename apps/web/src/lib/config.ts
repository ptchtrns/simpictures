import 'server-only';

import { ok, err } from '@/lib/utils/result';
import { configSchema } from './config.schema';

export { configSchema };
export type { Config } from './config.schema';

export function getConfig() {
  const result = configSchema.safeParse(process.env);
  if (!result.success) return err({ reason: 'Config' } as const);
  return ok(result.data);
}
