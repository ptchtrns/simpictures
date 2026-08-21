import { z } from 'zod';

export const configSchema = z.object({
  AWS_REGION: z.string().min(1),
  AWS_ACCESS_KEY_ID: z.string().min(1),
  AWS_SECRET_ACCESS_KEY: z.string().min(1),
  IMAGE_PROCESS_LAMBDA_ARN: z.string().min(1),
  GDPR_EXPORT_LAMBDA_ARN: z.string().min(1),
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
  DISCORD_BOT_API_KEY: z.string().min(1),
  APP_ENV: z.string().min(1),
  NEXT_PUBLIC_BASE_URL: z.string().min(1),
  NEXT_PUBLIC_DISCORD_INVITE_URL: z.string().min(1),
  NEXT_PUBLIC_DISCORD_CLIENT_ID: z.string().min(1),
  NEXT_PUBLIC_INSTAGRAM_URL: z.string().min(1),
  NEXT_PUBLIC_FACEBOOK_URL: z.string().min(1),
  NEXT_PUBLIC_BLUESKY_URL: z.string().min(1),
  NEXT_PUBLIC_YOUTUBE_URL: z.string().min(1),
  NEXT_PUBLIC_TRELLO_ROADMAP_URL: z.string().min(1),
  NEXT_PUBLIC_FEEDBACK_FORM_URL: z.string().min(1),
});

export type Config = z.infer<typeof configSchema>;
