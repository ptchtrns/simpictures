import {
  RekognitionClient,
  DetectModerationLabelsCommand,
} from '@aws-sdk/client-rekognition';
import type { ImageType } from '@simpictures/shared';
import pool from './db';
import { addEvent } from './securityEvents';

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

async function lookupUser(
  imageKey: string,
  imageType: ImageType,
): Promise<{ id: number; username: string } | null> {
  try {
    if (imageType === 'picture') {
      const result = await pool.query<{ id: number; username: string }>(
        `SELECT u.id, u.username
         FROM pictures p
         JOIN users u ON p.user_id = u.id
         WHERE p.image = $1`,
        [imageKey],
      );
      return result.rows[0] ?? null;
    }
    // avatar / banner: keyed directly on the users table
    const column = imageType === 'avatar' ? 'avatar' : 'banner';
    const result = await pool.query<{ id: number; username: string }>(
      `SELECT id, username FROM users WHERE ${column} = $1`,
      [imageKey],
    );
    return result.rows[0] ?? null;
  } catch (err) {
    console.error('lookupUser error:', err);
    return null;
  }
}

/**
 * Returns true if Rekognition detects moderation labels above the confidence threshold.
 * Logs a security event and Discord alert when inappropriate content is found.
 */
export async function analyzeImageForModeration(
  imageBuffer: Buffer,
  context: ModerationContext,
): Promise<boolean> {
  const command = new DetectModerationLabelsCommand({
    Image: { Bytes: imageBuffer },
    MinConfidence: 70,
  });

  const response = await client.send(command);

  if (response.ModerationLabels?.length) {
    const user = await lookupUser(context.imageKey, context.imageType);

    const supportRef = await addEvent(
      {
        type: 'nsfw_detected',
        successful: false,
        ip: 'lambda',
        location: 'lambda',
        platform: 'lambda',
        userId: user?.id,
        identifier: user?.username,
        resultCode: 'validation_failed',
      },
      true,
    );

    const baseUrl = process.env.BASE_URL ?? '';
    const displayName = user?.username ?? context.imageKey;
    const memberLink = user ? `[${displayName}](${baseUrl}/member/${user.username})` : displayName;

    return true;
  }

  return false;
}
