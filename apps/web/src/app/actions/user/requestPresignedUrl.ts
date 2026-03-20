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
import { getS3Client } from '@/lib/imageProcessing/s3Operations';
import z from 'zod';
import { Area } from 'react-easy-crop';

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
  crop: Area;
  imageType: "picture" | "avatar" | "banner";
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

  const UploadPayloadSchema = z.object({
    imageType: z.enum(['picture', 'avatar', 'banner']),
    crop: z
      .object({
        width: z.number().positive(),
        height: z.number().positive(),
        x: z.number().nonnegative(),
        y: z.number().nonnegative(),
      })
      .refine(
        (crop) =>
          [16 / 9, 16 / 10, 3 / 2].some(
            (r) => Math.abs(crop.width / crop.height - r) < 0.01,
          ),
        { message: 'Crop ratio is not allowed.' },
      ),
  });

  const validateCrop = await UploadPayloadSchema.safeParseAsync({
    imageType: payload.imageType,
    crop: payload.crop,
  });

  if (!validateCrop.success) {
    const message =
      validateCrop.error.issues[0]?.message ?? 'Error uploading picture.';
    return createErrorResponse(message);
  }

  const s3client: S3Client = getS3Client();

  const uuid = uuidv4();
  
  const generateObjectKey = (uuid: string, imageType: 'picture' | 'avatar' | 'banner'): string => {
    if (imageType === 'picture') return `pictures/v2/${uuid}.jpg`;
    if (imageType === 'avatar') return `users/avatar/v2/${uuid}.jpg`;
    return `users/banner/v2/${uuid}.jpg`;
  };

  const objectKey = generateObjectKey(uuid, payload.imageType);

  const { url, fields } = await createPresignedPost(s3client, {
    Bucket: 'simpictures-uploads',
    Key: objectKey,
    Conditions: [
      { bucket: 'simpictures-uploads' }, // Bucket name
      { key: objectKey }, // Object key
      ['content-length-range', 1024, 16 * 1024 * 1024], // File size limit (1KB to 16MB)
      ['starts-with', '$Content-Type', 'image/'], // Ensure Content-Type starts with "image/"
    ],
    Fields: {
      'Content-Type': imageMimeType,
      'x-amz-meta-process': 'true',
      'x-amz-meta-crop': JSON.stringify(payload.crop), // e.g. '{"x":0,"y":0,"w":100,"h":100}'
      'x-amz-meta-image-type': payload.imageType,
      'x-amz-meta-image-key': uuid,
    },
    Expires: 120, // Two minutes
  });

  return createResponse({
    uuid: uuid,
    presignedUrl: url,
    fields,
  });
}
