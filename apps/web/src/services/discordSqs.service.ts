import { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs';
import type { DiscordSqsMessage } from '@simpictures/shared';
import 'server-only';

export const sendDiscordMessage = async (
  message: DiscordSqsMessage,
): Promise<void> => {
  if (
    !process.env.AWS_REGION ||
    !process.env.AWS_ACCESS_KEY_ID ||
    !process.env.AWS_SECRET_ACCESS_KEY
  ) {
    console.error('AWS credentials not configured.');
    return;
  }

  const sqs = new SQSClient({
    region: process.env.AWS_REGION,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
  });

  await sqs
    .send(
      new SendMessageCommand({
        QueueUrl: process.env.DISCORD_SERVICE_QUEUE_URL,
        MessageBody: JSON.stringify(message),
      }),
    )
    .catch((error: unknown) => {
      console.error('Failed to send Discord SQS message:', error);
    });
};
