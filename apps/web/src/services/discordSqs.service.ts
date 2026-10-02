import { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs';
import type { DiscordSqsMessage } from '@simpictures/shared';
import 'server-only';

import { getConfig } from '@/lib/config';
import { localAwsConfig } from '@/lib/awsLocal';

export const sendDiscordMessage = async (
  message: DiscordSqsMessage,
): Promise<void> => {
  const [configError, config] = getConfig();
  if (configError) {
    console.error('Discord SQS not configured.');
    return;
  }

  const sqs = new SQSClient({
    region: config.AWS_REGION,
    credentials: {
      accessKeyId: config.AWS_ACCESS_KEY_ID,
      secretAccessKey: config.AWS_SECRET_ACCESS_KEY,
    },
    ...localAwsConfig(),
  });

  await sqs
    .send(
      new SendMessageCommand({
        QueueUrl: config.DISCORD_SERVICE_QUEUE_URL,
        MessageBody: JSON.stringify(message),
      }),
    )
    .catch((error: unknown) => {
      console.error('Failed to send Discord SQS message:', error);
    });
};
