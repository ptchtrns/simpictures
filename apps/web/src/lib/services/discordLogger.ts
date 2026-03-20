import axios from 'axios';
import 'server-only';

const discordLogger = async (title: string, message: string) => {
  await axios
    .post(
      `${process.env.DISCORD_SERVICE_BASE_URL}/discord/log`,
      {
        title,
        message,
        environment: process.env.NODE_ENV ?? 'unknown',
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'X-API-KEY': process.env.DISCORD_SERVICE_KEY,
        },
      },
    )
    .then((response) => {
      console.log('Success:', response.data);
    })
    .catch((error) => {
      console.error('Error:', error);
    });
};

export default discordLogger;
