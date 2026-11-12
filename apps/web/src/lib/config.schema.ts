import { z } from 'zod';

// Credentials of a third-party integration, see INTEGRATIONS below.
const integrationKey = z.string().min(1).optional();

const baseSchema = z.object({
  NODE_ENV: z.string().optional(),
  AWS_REGION: z.string().min(1),
  AWS_ACCESS_KEY_ID: z.string().min(1),
  AWS_SECRET_ACCESS_KEY: z.string().min(1),
  IMAGE_PROCESS_LAMBDA_ARN: z.string().min(1),
  GDPR_EXPORT_LAMBDA_ARN: z.string().min(1),
  DATABASE_URL: z.string().min(1),
  EDGE_CONFIG: integrationKey,
  ZEPTOMAIL_URL: integrationKey,
  ZEPTOMAIL_TOKEN: integrationKey,
  MAILPIT_URL: z.string().optional(),
  MAINTENANCE: z.string().min(1),
  IVAO_CLIENT_ID: integrationKey,
  IVAO_CLIENT_SECRET: integrationKey,
  EXAMPLE_EVENTS: z.string().min(1),
  SECRET_BREVO_API_KEY: integrationKey,
  DISCORD_SERVICE_QUEUE_URL: z.string().min(1),
  DISCORD_CLIENT_SECRET: integrationKey,
  INGEST_KEY: z.string().min(1),
  DISCORD_BOT_API_KEY: z.string().min(1),
  // HMAC key of the stored recovery code hashes, see lib/utils/recoveryCodes
  RECOVERY_CODE_KEY: z.string().min(32),
  PATREON_CLIENT_SECRET: integrationKey,
  PATREON_CAMPAIGN_ID: integrationKey,
  PATREON_TIER_SUPPORTER_ID: integrationKey,
  PATREON_TIER_SUPER_SUPPORTER_ID: integrationKey,
  PATREON_TIER_SPONSOR_ID: integrationKey,
  PATREON_WEBHOOK_SECRET: integrationKey,
  OPENAI_API_KEY: integrationKey,
  GOOGLE_CLIENT_ID: integrationKey,
  GOOGLE_CLIENT_SECRET: integrationKey,
  // Model of the AI airline lookup, defaults to AIRLINE_LOOKUP_MODEL
  OPENAI_MODEL: z.string().optional(),
  NEXT_PUBLIC_PATREON_CLIENT_ID: integrationKey,
  APP_ENV: z.string().min(1),
  NEXT_PUBLIC_BASE_URL: z.string().min(1),
  NEXT_PUBLIC_CDN_BASE_URL: z.string().min(1),
  NEXT_PUBLIC_DISCORD_INVITE_URL: z.string().min(1),
  NEXT_PUBLIC_DISCORD_CLIENT_ID: integrationKey,
  NEXT_PUBLIC_INSTAGRAM_URL: z.string().min(1),
  NEXT_PUBLIC_FACEBOOK_URL: z.string().min(1),
  NEXT_PUBLIC_BLUESKY_URL: z.string().min(1),
  NEXT_PUBLIC_YOUTUBE_URL: z.string().min(1),
  NEXT_PUBLIC_PATREON_URL: z.string().min(1),
  NEXT_PUBLIC_TRELLO_ROADMAP_URL: z.string().min(1),
  NEXT_PUBLIC_FEEDBACK_FORM_URL: z.string().min(1),
  // Unset until the repository is public, the support page then disables its link
  NEXT_PUBLIC_GITHUB_URL: z.string().optional(),
});

type ConfigKey = keyof z.infer<typeof baseSchema>;

/*
 * Third-party integrations, grouped by the keys each one needs. Outside
 * production they are optional: without credentials the feature is disabled
 * (and listed once at startup) instead of failing at call time, so work that
 * does not touch an integration needs none of its keys. Read them through
 * getIntegration() in lib/config.ts.
 */
export const INTEGRATIONS = {
  edgeConfig: {
    label: 'Edge Config (sign-in/sign-up kill switches)',
    keys: ['EDGE_CONFIG'],
  },
  zeptomail: {
    label: 'ZeptoMail (e-mail, Mailpit is used when MAILPIT_URL is set)',
    keys: ['ZEPTOMAIL_URL', 'ZEPTOMAIL_TOKEN'],
  },
  brevo: {
    label: 'Brevo (newsletter)',
    keys: ['SECRET_BREVO_API_KEY'],
  },
  ivao: {
    label: 'IVAO (events, example events are shown instead)',
    keys: ['IVAO_CLIENT_ID', 'IVAO_CLIENT_SECRET'],
  },
  discord: {
    label: 'Discord (account connection)',
    keys: ['NEXT_PUBLIC_DISCORD_CLIENT_ID', 'DISCORD_CLIENT_SECRET'],
  },
  patreon: {
    label: 'Patreon (account connection, supporter roles)',
    keys: [
      'NEXT_PUBLIC_PATREON_CLIENT_ID',
      'PATREON_CLIENT_SECRET',
      'PATREON_CAMPAIGN_ID',
      'PATREON_TIER_SUPPORTER_ID',
      'PATREON_TIER_SUPER_SUPPORTER_ID',
      'PATREON_TIER_SPONSOR_ID',
      'PATREON_WEBHOOK_SECRET',
    ],
  },
  google: {
    label: 'Google (sign-in and account connection)',
    keys: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
  },
  openai: {
    label: 'OpenAI (AI lookup on the airline form)',
    keys: ['OPENAI_API_KEY'],
  },
} as const satisfies Record<
  string,
  { label: string; keys: readonly ConfigKey[] }
>;

export type IntegrationName = keyof typeof INTEGRATIONS;

export function isIntegrationConfigured(
  config: Partial<Record<ConfigKey, unknown>>,
  name: IntegrationName,
): boolean {
  return INTEGRATIONS[name].keys.every((key) => Boolean(config[key]));
}

// Production builds and deployed environments get no dev defaults and need
// every integration. NODE_ENV alone is not enough: the prebuild config check
// runs before Next sets it.
function isStrict(env: { NODE_ENV?: string; APP_ENV?: string }) {
  return (
    env.NODE_ENV === 'production' ||
    env.APP_ENV === 'production' ||
    env.APP_ENV === 'staging'
  );
}

const strictSchema = baseSchema.superRefine((config, ctx) => {
  if (!isStrict(config)) return;
  for (const { keys } of Object.values(INTEGRATIONS)) {
    for (const key of keys) {
      if (!config[key]) {
        ctx.addIssue({
          code: 'custom',
          message: 'Required outside development',
          path: [key],
        });
      }
    }
  }
});

/*
 * Local values for the core keys, so a contributor can boot the app against
 * the docker-compose stack without an .env. Integrations get no placeholders,
 * a missing one is simply disabled.
 *
 * Applied only in development, see `isStrict`.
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
  MAILPIT_URL: 'http://localhost:8025',
  MAINTENANCE: 'FALSE',
  EXAMPLE_EVENTS: 'TRUE',
  DISCORD_SERVICE_QUEUE_URL:
    'http://localhost:4566/000000000000/simpictures-discord-bot-dev',
  INGEST_KEY: 'dev-ingest-key',
  DISCORD_BOT_API_KEY: 'dev-bot-api-key',
  RECOVERY_CODE_KEY: 'dev-recovery-code-key-not-for-production',
  APP_ENV: 'development',
  NEXT_PUBLIC_BASE_URL: 'http://localhost:3000',
  NEXT_PUBLIC_CDN_BASE_URL: 'http://localhost:4566/simpictures-cdn',
  NEXT_PUBLIC_DISCORD_INVITE_URL: 'https://discord.gg/s2AkCsBPj3',
  NEXT_PUBLIC_INSTAGRAM_URL: 'https://www.instagram.com/simpictures_official/',
  NEXT_PUBLIC_FACEBOOK_URL: 'https://www.facebook.com/',
  NEXT_PUBLIC_BLUESKY_URL: 'https://bsky.app/profile/simpictures.com',
  NEXT_PUBLIC_YOUTUBE_URL: 'https://www.youtube.com/',
  NEXT_PUBLIC_PATREON_URL: 'https://www.patreon.com/',
  NEXT_PUBLIC_TRELLO_ROADMAP_URL: 'https://trello.com/',
  NEXT_PUBLIC_FEEDBACK_FORM_URL: 'https://tally.so/',
};

function withDevDefaults(raw: unknown) {
  const env = (raw ?? {}) as Record<string, string | undefined>;

  if (isStrict(env)) return env;

  const provided = Object.fromEntries(
    Object.entries(env).filter(
      ([, value]) => value !== undefined && value !== '',
    ),
  );

  return { ...devDefaults, ...provided };
}

export const configSchema = z.preprocess(withDevDefaults, strictSchema);

export type Config = z.infer<typeof baseSchema>;
