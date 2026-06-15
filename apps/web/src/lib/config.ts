import 'server-only';

import { z } from 'zod';
import { ok, err } from '@/lib/utils/result';

export const configSchema = z.object({
  AWS_REGION: z.string().min(1),
  AWS_ACCESS_KEY_ID: z.string().min(1),
  AWS_SECRET_ACCESS_KEY: z.string().min(1),
  IMAGE_PROCESS_LAMBDA_ARN: z.string().min(1),
  DATABASE_URL: z.string().min(1),
  EDGE_CONFIG: z.string().min(1),
  ZEPTOMAIL_URL: z.string().min(1),
  ZEPTOMAIL_TOKEN: z.string().min(1),
  MAINTENANCE: z.string().min(1),
  IVAO_CLIENT_ID: z.string().min(1),
  IVAO_CLIENT_SECRET: z.string().min(1),
  EXAMPLE_EVENTS: z.string().min(1),
  SECRET_BREVO_API_KEY: z.string().min(1),
  DISCORD_SERVICE_QUEUE_URL: z.string().min(1),
  DISCORD_CLIENT_SECRET: z.string().min(1),
  INGEST_KEY: z.string().min(1),
  NODE_ENV: z.string().min(1),
  NEXT_PUBLIC_BASE_URL: z.string().min(1),
  NEXT_PUBLIC_DISCORD_INVITE_URL: z.string().min(1),
  NEXT_PUBLIC_DISCORD_CLIENT_ID: z.string().min(1),
});

export type Config = z.infer<typeof configSchema>;

export function getConfig() {
  const result = configSchema.safeParse(process.env);
  if (!result.success) return err({ reason: 'Config' } as const);
  return ok(result.data);
}
