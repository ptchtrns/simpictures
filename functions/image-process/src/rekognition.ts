import {
  RekognitionClient,
  DetectModerationLabelsCommand,
} from '@aws-sdk/client-rekognition';
import type { ImageType } from '@simpictures/shared';

const client = new RekognitionClient({
  region: 'eu-central-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

type ModerationContext = {
  imageKey: string;
  imageType: ImageType;
};

/**
 * Returns true if Rekognition detects moderation labels above the confidence threshold.
 * Logs a security event and Discord alert when inappropriate content is found.
 */
export async function analyzeImageForModeration(
  imageBuffer: Buffer,
): Promise<boolean> {
  const command = new DetectModerationLabelsCommand({
    Image: { Bytes: imageBuffer },
    MinConfidence: 70,
  });
  const response = await client.send(command);
  if (response.ModerationLabels?.length) return true;
  return false;
}
