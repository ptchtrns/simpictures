import 'server-only';

import { createPresignedPost } from '@aws-sdk/s3-presigned-post';
import { S3Client } from '@aws-sdk/client-s3';
import { v4 as uuidv4 } from 'uuid';
import { getS3Client } from '@/services/s3.service';
import z from 'zod';
import { Area } from 'react-easy-crop';
import { IMAGE_TYPES, isAllowedRatio } from '@simpictures/shared';
import type { ImageType } from '@simpictures/shared';
import type { SessionUserRow } from '@/db/queries/sessions';
import { ok, err } from '@/lib/utils/result';
import { getConfig } from '@/lib/config';
import {
  addEvent,
  hasTooManyAttempts,
} from '@/services/securityEvents.service';

type PresignedUrlResult = {
  uuid: string;
  presignedUrl: string;
  fields: Record<string, string>;
};

type RequestPresignedUrlPayload = {
  imageMimeType: string;
  crop: Area;
  imageType: ImageType;
  user: SessionUserRow;
  ip: string;
  location: string;
};

export async function requestPresignedUrl(payload: RequestPresignedUrlPayload) {
  const { imageMimeType, user, ip, location } = payload;

  const blocked = await hasTooManyAttempts({
    userId: user.id,
    types: ['image_upload'],
    limit: 20,
    hours: 24,
    includeSuccessful: true,
  });

  if (blocked) {
    const supportUuid = await addEvent(
      {
        type: 'image_upload',
        successful: false,
        ip,
        location,
        userId: user.id,
        resultCode: 'rate_limited',
      },
      true,
    );
    return err({ reason: 'UploadQuota' as const, supportUuid });
  }

  await addEvent({
    type: 'image_upload',
    successful: true,
    ip,
    location,
    userId: user.id,
    resultCode: 'uploaded',
  });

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

  if (!validateCrop.success) return err({ reason: 'InvalidCrop' as const });

  const s3client: S3Client = getS3Client();

  const uuid = uuidv4();

  const uploadPaths: Record<ImageType, string> = {
    picture: `pictures/v2/${uuid}.jpg`,
    avatar: `avatars/v2/${uuid}.jpg`,
    banner: `banners/v2/${uuid}.jpg`,
  };

  const objectKey = uploadPaths[payload.imageType];

  const uploadBucket =
    config.APP_ENV === 'production'
      ? 'simpictures-uploads-prod'
      : config.APP_ENV === 'staging'
        ? 'simpictures-uploads-staging'
        : 'simpictures-uploads-dev';

  const { url, fields } = await createPresignedPost(s3client, {
    Bucket: uploadBucket,
    Key: objectKey,
    Conditions: [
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
      'x-amz-meta-environment': config.APP_ENV,
    },
    Expires: 120,
  });

  return ok({
    uuid,
    presignedUrl: url,
    fields,
  } satisfies PresignedUrlResult);
}
