import 'dotenv/config';

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`Missing required environment variable: ${key}`);
  return value;
}

export const config = {
  sqs: {
    queueUrl: requireEnv('DISCORD_SERVICE_QUEUE_URL'),
    region: requireEnv('AWS_REGION'),
  },
  discord: {
    token: requireEnv('DISCORD_TOKEN'),
    guildId: requireEnv('DISCORD_GUILD_ID'),
    memberRoleId: requireEnv('DISCORD_MEMBER_ROLE_ID'),
    supporterRoleId: requireEnv('DISCORD_SUPPORTER_ROLE_ID'),
    emojis: {
      simpictures: requireEnv('DISCORD_EMOJI_SIMPICTURES'),
    },
    channels: {
      queue: requireEnv('DISCORD_QUEUE_CHANNEL_ID'),
      feed: requireEnv('DISCORD_FEED_CHANNEL_ID'),
      highlights: requireEnv('DISCORD_HIGHLIGHTS_CHANNEL_ID'),
      init: requireEnv('DISCORD_VERIFY_CHANNEL_ID'),
    },
  },
  websiteBaseUrl: requireEnv('WEBSITE_BASE_URL'),
  websiteApiKey: requireEnv('WEBSITE_API_KEY'),
} as const;
