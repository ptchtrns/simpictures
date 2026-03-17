'use server';

import pgConnect from '@/lib/db/pgConnect';
import { createPresignedPost } from '@aws-sdk/s3-presigned-post';
import { S3Client } from '@aws-sdk/client-s3';
import { v4 as uuidv4 } from 'uuid';
import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import { ApiResponse } from '@/app/types/response';
import {
  createErrorResponse,
  createResponse,
} from '@/lib/utils/createResponse';
import { sessionUserIsActive } from '@/lib/services/auth/authPredicates';

/**
 * Generate and return image uuid name and with presignedurl
 * @returns
 */

type Fields = Record<string, string>;

type ReturnType = {
  uuid: string;
  presignedUrl: string;
  fields: Fields;
};

type RequestPresignedUrlPayload = {
  imageMimeType: string;
};

export async function requestPresignedUrl(
  payload: RequestPresignedUrlPayload,
): Promise<ApiResponse<ReturnType | null>> {
  const { imageMimeType } = payload;
  const user = await getSessionUser();

  if (!sessionUserIsActive(user))
    return createErrorResponse('Not enough permissions for this action.');

  const client = await pgConnect();

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0); // Set to the start of today's day (midnight)

  const current = (
    await client.query(
      `
    SELECT COUNT(*)
    FROM upload_log
    WHERE user_id = $1
    AND created_at >= $2
    AND created_at <= NOW();
    `,
      [user.id, startOfDay],
    )
  ).rows[0]['count'];

  // TODO: Notify in logs whenever this occurs
  if (current > 20)
    return createErrorResponse(
      'Upload limit reached, please try again later or contact support',
    );

  await client.query(`INSERT INTO upload_log (user_id) VALUES ($1)`, [user.id]);

  if (
    !process.env.AWS_REGION ||
    !process.env.AWS_ACCESS_KEY_ID ||
    !process.env.AWS_SECRET_ACCESS_KEY
  ) {
    return createErrorResponse('Server error');
  }

  const s3client: S3Client = new S3Client({
    region: process.env.AWS_REGION,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
  });

  const image = uuidv4();

  const { url, fields } = await createPresignedPost(s3client, {
    Bucket: 'simpictures-temp',
    Key: image,
    Conditions: [
      { bucket: 'simpictures-temp' }, // Bucket name
      { key: image }, // Object key
      ['content-length-range', 1024, 16 * 1024 * 1024], // File size limit (1KB to 16MB)
      ['starts-with', '$Content-Type', 'image/'], // Ensure Content-Type starts with "image/"
    ],
    Fields: {
      'Content-Type': imageMimeType, // Replace with the actual MIME type
    },
    Expires: 120, // Expiration time in seconds
  });

  return createResponse({
    uuid: image,
    presignedUrl: url,
    fields,
  });
}
