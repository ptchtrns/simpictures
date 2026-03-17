import './config'; // Validates env vars early — throws on missing required vars
import app from './app';
import { discordBot } from './bot/discord-bot.service';
import { config } from './config';
import { db } from './db/database';

async function main(): Promise<void> {
  await discordBot.start();

  const server = app.listen(config.port, () => {
    console.log(`Server running on port ${config.port}`);
  });

  const shutdown = async (signal: string) => {
    console.log(`Received ${signal}, shutting down...`);
    server.close(async () => {
      await discordBot.stop();
      await db.close();
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
