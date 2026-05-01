import 'dotenv/config';

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`Missing required environment variable: ${key}`);
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 3001),
  apiKey: requireEnv('DISCORD_SERVICE_KEY'),
  database: {
    connectionString: requireEnv('DATABASE_URL'),
  },
  discord: {
    token: requireEnv('DISCORD_TOKEN'),
    channels: {
      queue: requireEnv('DISCORD_QUEUE_CHANNEL_ID'),
      logs: requireEnv('DISCORD_LOGS_CHANNEL_ID'),
      feed: requireEnv('DISCORD_FEED_CHANNEL_ID'),
    },
  },
} as const;
