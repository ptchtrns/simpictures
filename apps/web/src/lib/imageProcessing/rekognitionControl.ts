import 'server-only';
import {
  RekognitionClient,
  DetectModerationLabelsCommand,
} from '@aws-sdk/client-rekognition';
import discordLogger from '../services/discordLogger';
import { addEvent } from '../services/securityEvents';

type ModerationContext = {
  userId: number;
  username: string;
  ip: string;
  location: string;
  platform?: string;
};

function getRekognitionClient(): RekognitionClient {
  const region = 'eu-central-1';
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;

  if (!accessKeyId || !secretAccessKey) {
    throw new Error('AWS environment variables not properly configured');
  }

  const rekognitionClient = new RekognitionClient({
    region,
    credentials: { accessKeyId, secretAccessKey },
  });

  return rekognitionClient;
}

export async function analyzeImageForModeration(
  imageBuffer: Buffer,
  context: ModerationContext,
): Promise<boolean> {
  const client = getRekognitionClient();

  const command = new DetectModerationLabelsCommand({
    Image: { Bytes: imageBuffer },
    MinConfidence: 70,
  });

  const response = await client.send(command);

  if (response.ModerationLabels?.length) {
    const supportRef = await addEvent(
      {
        type: 'nsfw_detected',
        successful: false,
        ip: context.ip,
        location: context.location,
        platform: context.platform,
        userId: context.userId,
        identifier: context.username,
        resultCode: 'validation_failed',
      },
      true,
    );
    await discordLogger(
      'Possible NSFW detected',
      `[${context.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${context.username}) — ref: ${supportRef}`,
    );
    return true;
  }

  return false;
}
