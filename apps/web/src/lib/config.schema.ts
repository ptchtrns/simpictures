import { z } from 'zod';

const baseSchema = z.object({
  AWS_REGION: z.string().min(1),
  AWS_ACCESS_KEY_ID: z.string().min(1),
  AWS_SECRET_ACCESS_KEY: z.string().min(1),
  IMAGE_PROCESS_LAMBDA_ARN: z.string().min(1),
  GDPR_EXPORT_LAMBDA_ARN: z.string().min(1),
  DATABASE_URL: z.string().min(1),
  EDGE_CONFIG: z.string().min(1),
  ZEPTOMAIL_URL: z.string().min(1),
  ZEPTOMAIL_TOKEN: z.string().min(1),
  MAILPIT_URL: z.string().optional(),
  MAINTENANCE: z.string().min(1),
  IVAO_CLIENT_ID: z.string().min(1),
  IVAO_CLIENT_SECRET: z.string().min(1),
  EXAMPLE_EVENTS: z.string().min(1),
  SECRET_BREVO_API_KEY: z.string().min(1),
  DISCORD_SERVICE_QUEUE_URL: z.string().min(1),
  DISCORD_CLIENT_SECRET: z.string().min(1),
  INGEST_KEY: z.string().min(1),
  DISCORD_BOT_API_KEY: z.string().min(1),
  PATREON_CLIENT_SECRET: z.string().min(1),
  PATREON_CAMPAIGN_ID: z.string().min(1),
  PATREON_TIER_SUPPORTER_ID: z.string().min(1),
  PATREON_TIER_SUPER_SUPPORTER_ID: z.string().min(1),
  PATREON_TIER_SPONSOR_ID: z.string().min(1),
  PATREON_WEBHOOK_SECRET: z.string().min(1),
  NEXT_PUBLIC_PATREON_CLIENT_ID: z.string().min(1),
  APP_ENV: z.string().min(1),
  NEXT_PUBLIC_BASE_URL: z.string().min(1),
  NEXT_PUBLIC_CDN_BASE_URL: z.string().min(1),
  NEXT_PUBLIC_DISCORD_INVITE_URL: z.string().min(1),
  NEXT_PUBLIC_DISCORD_CLIENT_ID: z.string().min(1),
  NEXT_PUBLIC_INSTAGRAM_URL: z.string().min(1),
  NEXT_PUBLIC_FACEBOOK_URL: z.string().min(1),
  NEXT_PUBLIC_BLUESKY_URL: z.string().min(1),
  NEXT_PUBLIC_YOUTUBE_URL: z.string().min(1),
  NEXT_PUBLIC_PATREON_URL: z.string().min(1),
  NEXT_PUBLIC_TRELLO_ROADMAP_URL: z.string().min(1),
  NEXT_PUBLIC_FEEDBACK_FORM_URL: z.string().min(1),
});

/*
 * Every field above is required, which means a contributor cannot boot the app
 * without third-party credentials they have no way to obtain (ZeptoMail, Brevo,
 * IVAO, Vercel Edge Config). These placeholders let the app start against the
 * local MiniStack stack; anything that genuinely talks to those services still
 * fails at call time, which is the honest outcome.
 *
 * Applied only outside production builds — see `withDevDefaults`.
 */
const devDefaults: Record<string, string> = {
  AWS_REGION: 'eu-north-1',
  AWS_ACCESS_KEY_ID: 'test',
  AWS_SECRET_ACCESS_KEY: 'test',
  IMAGE_PROCESS_LAMBDA_ARN:
    'arn:aws:lambda:eu-north-1:000000000000:function:simpictures-image-process-dev',
  GDPR_EXPORT_LAMBDA_ARN:
    'arn:aws:lambda:eu-north-1:000000000000:function:simpictures-gdpr-export-dev',
  GDPR_EXPORT_PASSPHRASE: 'dev-passphrase',
  DATABASE_URL: 'postgresql://user:password@localhost:3001/simpictures',
  EDGE_CONFIG: 'https://edge-config.vercel.com/dev',
  ZEPTOMAIL_URL: 'api.zeptomail.eu/',
  ZEPTOMAIL_TOKEN: 'dev-token',
  MAINTENANCE: 'FALSE',
  IVAO_CLIENT_ID: 'dev-ivao-client-id',
  IVAO_CLIENT_SECRET: 'dev-ivao-client-secret',
  EXAMPLE_EVENTS: 'TRUE',
  SECRET_BREVO_API_KEY: 'dev-brevo-key',
  DISCORD_SERVICE_QUEUE_URL:
    'http://localhost:4566/000000000000/simpictures-discord-bot-dev',
  DISCORD_CLIENT_SECRET: 'dev-discord-client-secret',
  INGEST_KEY: 'dev-ingest-key',
  DISCORD_BOT_API_KEY: 'dev-bot-api-key',
  APP_ENV: 'development',
  NEXT_PUBLIC_BASE_URL: 'http://localhost:3000',
  NEXT_PUBLIC_CDN_BASE_URL: 'http://localhost:4566/simpictures-cdn',
  NEXT_PUBLIC_DISCORD_INVITE_URL: 'https://discord.gg/s2AkCsBPj3',
  NEXT_PUBLIC_DISCORD_CLIENT_ID: 'dev-discord-client-id',
  NEXT_PUBLIC_INSTAGRAM_URL: 'https://www.instagram.com/simpictures_official/',
  NEXT_PUBLIC_FACEBOOK_URL: 'https://www.facebook.com/',
  NEXT_PUBLIC_BLUESKY_URL: 'https://bsky.app/profile/simpictures.com',
  NEXT_PUBLIC_YOUTUBE_URL: 'https://www.youtube.com/',
  NEXT_PUBLIC_TRELLO_ROADMAP_URL: 'https://trello.com/',
  NEXT_PUBLIC_FEEDBACK_FORM_URL: 'https://tally.so/',
};

function withDevDefaults(raw: unknown) {
  const env = (raw ?? {}) as Record<string, string | undefined>;

  // Gate on NODE_ENV rather than APP_ENV: a production build never relaxes,
  // even if APP_ENV is missing or wrong.
  if (env.NODE_ENV === 'production') return env;

  const provided = Object.fromEntries(
    Object.entries(env).filter(
      ([, value]) => value !== undefined && value !== '',
    ),
  );

  return { ...devDefaults, ...provided };
}

export const configSchema = z.preprocess(withDevDefaults, baseSchema);

export type Config = z.infer<typeof baseSchema>;
