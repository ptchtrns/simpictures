import 'server-only';

import pool from '@/lib/db/pool';
import { createPresignedPost } from '@aws-sdk/s3-presigned-post';
import { S3Client } from '@aws-sdk/client-s3';
import { v4 as uuidv4 } from 'uuid';
import { getS3Client } from '@/services/s3.service';
import z from 'zod';
import { Area } from 'react-easy-crop';
import { IMAGE_TYPES, isAllowedRatio } from '@simpictures/shared';
import type { ImageType } from '@simpictures/shared';
import SessionUser from '@/types/SessionUser';
import { ok, err } from '@/lib/utils/result';
import { getConfig } from '@/lib/config';

type PresignedUrlResult = {
  uuid: string;
  presignedUrl: string;
  fields: Record<string, string>;
};

type RequestPresignedUrlPayload = {
  imageMimeType: string;
  crop: Area;
  imageType: ImageType;
  user: SessionUser;
};

export async function requestPresignedUrl(payload: RequestPresignedUrlPayload) {
  const { imageMimeType, user } = payload;

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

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
  if (current > 20) return err({ reason: 'UploadQuota' });

  await pool.query(`INSERT INTO upload_log (user_id) VALUES ($1)`, [user.id]);

  const [configErr, config] = getConfig();
  if (configErr) return err(configErr);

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

  if (!validateCrop.success) return err({ reason: 'InvalidCrop' });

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
      { bucket: 'simpictures-uploads' },
      { key: objectKey },
      ['content-length-range', 1024, 16 * 1024 * 1024],
      ['starts-with', '$Content-Type', 'image/'],
    ],
    Fields: {
      'Content-Type': imageMimeType,
      'x-amz-meta-process': 'true',
      'x-amz-meta-crop': JSON.stringify(payload.crop),
      'x-amz-meta-image-type': payload.imageType,
      'x-amz-meta-image-key': uuid,
      'x-amz-meta-user-id': user.id.toString(),
      'x-amz-meta-environment': config.APPLICATION_ENVIRONMENT,
    },
    Expires: 120,
  });

  return ok({
    uuid,
    presignedUrl: url,
    fields,
  } satisfies PresignedUrlResult);
}
