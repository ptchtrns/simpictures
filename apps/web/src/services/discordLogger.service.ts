import { sendDiscordMessage } from './discordSqs.service';

const discordLogger = async (title: string, message: string) => {
  await sendDiscordMessage({
    type: 'log',
    title,
    message,
    environment: process.env.NODE_ENV ?? 'unknown',
  });
};

export default discordLogger;
