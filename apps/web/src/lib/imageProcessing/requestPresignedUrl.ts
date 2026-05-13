import 'server-only';

import pool from '@/lib/db/pool';
import { createPresignedPost } from '@aws-sdk/s3-presigned-post';
import { S3Client } from '@aws-sdk/client-s3';
import { v4 as uuidv4 } from 'uuid';
import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import { sessionUserIsActive } from '@/lib/services/auth/authPredicates';
import { getS3Client } from '@/lib/imageProcessing/s3Operations';
import z from 'zod';
import { Area } from 'react-easy-crop';
import { IMAGE_TYPES, isAllowedRatio } from '@simpictures/shared';
import type { ImageType } from '@simpictures/shared';

type PresignedUrlResult = {
  uuid: string;
  presignedUrl: string;
  fields: Record<string, string>;
};

type RequestPresignedUrlPayload = {
  imageMimeType: string;
  crop: Area;
  imageType: ImageType;
};

export async function requestPresignedUrl(
  payload: RequestPresignedUrlPayload,
): Promise<PresignedUrlResult> {
  const { imageMimeType } = payload;
  const user = await getSessionUser();

  if (!sessionUserIsActive(user))
    throw new Error('Not enough permissions for this action.');

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0); // Set to the start of today's day (midnight)

  const current = (
    await pool.query(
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
    throw new Error('Upload limit reached, please try again later or contact support');

  await pool.query(`INSERT INTO upload_log (user_id) VALUES ($1)`, [user.id]);

  if (
    !process.env.AWS_REGION ||
    !process.env.AWS_ACCESS_KEY_ID ||
    !process.env.AWS_SECRET_ACCESS_KEY ||
    !process.env.APPLICATION_ENVIRONMENT
  ) {
    throw new Error('Server error');
  }

  const UploadPayloadSchema = z
    .object({
      imageType: z.enum(IMAGE_TYPES),
      crop: z.object({
        width: z.number().positive(),
        height: z.number().positive(),
        x: z.number().nonnegative(),
        y: z.number().nonnegative(),
      }),
    })
    .refine(
      ({ imageType, crop }) =>
        isAllowedRatio(imageType, crop.width / crop.height),
      { message: 'Crop ratio is not allowed.' },
    );

  const validateCrop = await UploadPayloadSchema.safeParseAsync({
    imageType: payload.imageType,
    crop: payload.crop,
  });

  if (!validateCrop.success) {
    const message =
      validateCrop.error.issues[0]?.message ?? 'Error uploading picture.';
    throw new Error(message);
  }

  const s3client: S3Client = getS3Client();

  const uuid = uuidv4();

  const uploadPaths: Record<ImageType, string> = {
    picture: `pictures/v2/${uuid}.jpg`,
    avatar: `avatars/v2/${uuid}.jpg`,
    banner: `banners/v2/${uuid}.jpg`,
  };

  const objectKey = uploadPaths[payload.imageType];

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
      'x-amz-meta-crop': JSON.stringify(payload.crop),
      'x-amz-meta-image-type': payload.imageType,
      'x-amz-meta-image-key': uuid,
      'x-amz-meta-user-id': user.id.toString(),
      'x-amz-meta-environment': process.env.APPLICATION_ENVIRONMENT,
    },
    Expires: 120, // Two minutes
  });

  return {
    uuid: uuid,
    presignedUrl: url,
    fields,
  };
}
