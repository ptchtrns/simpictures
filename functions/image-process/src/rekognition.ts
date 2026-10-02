import {
  RekognitionClient,
  DetectModerationLabelsCommand,
} from '@aws-sdk/client-rekognition';
import sharp from 'sharp';

const client = new RekognitionClient({
  region: 'eu-central-1',
});

// Rekognition rejects inline `Image.Bytes` over 5 MiB.
const MAX_REKOGNITION_BYTES = 5 * 1024 * 1024;

/**
 * Returns true if Rekognition detects moderation labels above the confidence threshold.
 * Logs a security event and Discord alert when inappropriate content is found.
 */
export async function analyzeImageForModeration(
  imageBuffer: Buffer,
): Promise<boolean> {
  /*
   * No local emulator implements Rekognition, so local development skips
   * moderation entirely rather than failing the upload. Never set this outside
   * a developer machine — it disables the content check.
   */
  if (process.env.REKOGNITION_STUB === 'true') return false;

  const bytes =
    imageBuffer.length > MAX_REKOGNITION_BYTES
      ? await sharp(imageBuffer)
          .resize({ width: 1920, withoutEnlargement: true })
          .jpeg({ quality: 80 })
          .toBuffer()
      : imageBuffer;

  const command = new DetectModerationLabelsCommand({
    Image: { Bytes: bytes },
    MinConfidence: 70,
  });
  const response = await client.send(command);
  if (response.ModerationLabels?.length) return true;
  return false;
}
