import type { S3Event } from 'aws-lambda';
import sharp from 'sharp';
import { getRatioInfo, isImageType } from '@simpictures/shared';
import type { ImageType, WatermarkVariant } from '@simpictures/shared';
import type { CropArea, S3ObjectMetadata } from './types';
import { s3Delete, s3Get, s3Upload } from './s3Operations';
import { analyzeImageForModeration } from './rekognition';
import axios from 'axios';
import { encode } from 'blurhash';
import getAccentColor from './getAccentColor';
import { validateMagicBytes } from './validateMagicBytes';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CloudFrontClient, CreateInvalidationCommand } from '@aws-sdk/client-cloudfront';

async function applyWatermarkWithConfig(
  imageBuffer: Buffer,
  imageWidth: number,
  imageHeight: number,
  config: {
    x: number;
    y: number;
    scale: number;
    opacity: number;
    variant: WatermarkVariant;
  },
): Promise<Buffer> {
  const svgFile =
    config.variant === 'dark' ? 'watermark_dark.svg' : 'watermark_white.svg';
  const watermarkSvg = await readFile(join(__dirname, svgFile));

  const targetWidth = Math.max(
    1,
    Math.round(imageWidth * (config.scale / 100)),
  );

  const resized = await sharp(watermarkSvg)
    .resize(targetWidth)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const alphaFactor = config.opacity / 100;
  for (let i = 3; i < resized.data.length; i += 4) {
    resized.data[i] = Math.round(resized.data[i] * alphaFactor);
  }

  const watermark = await sharp(resized.data, {
    raw: {
      width: resized.info.width,
      height: resized.info.height,
      channels: 4,
    },
  })
    .png()
    .toBuffer();

  // config.x/y are percentages representing the center of the watermark
  const left = Math.max(
    0,
    Math.min(
      imageWidth - resized.info.width,
      Math.round((config.x / 100) * imageWidth - resized.info.width / 2),
    ),
  );
  const top = Math.max(
    0,
    Math.min(
      imageHeight - resized.info.height,
      Math.round((config.y / 100) * imageHeight - resized.info.height / 2),
    ),
  );

  return sharp(imageBuffer)
    .composite([{ input: watermark, left, top }])
    .jpeg({ quality: 100, chromaSubsampling: '4:4:4' })
    .toBuffer();
}

type WatermarkPayload = {
  image: string;
  x: number;
  y: number;
  scale: number;
  opacity: number;
  variant: WatermarkVariant;
};

export const handler = async (
  event: S3Event | WatermarkPayload,
): Promise<void> => {
  if ('Records' in event) {
    await Promise.all(event.Records.map(optimize));
  } else {
    await addWatermark(event);
  }
};

type IngestPayload =
  | {
      image_key: string;
      image_type: ImageType;
      user_id?: string;
      processing_failed: true;
      failure_reason: 'invalid_format' | 'processing_error';
    }
  | {
      image_key: string;
      image_type: 'picture';
      blurhash: string;
      inappropriate_detected: boolean;
      accent_color: string | null;
      processing_failed?: false;
    }
  | {
      image_key: string;
      image_type: 'avatar' | 'banner';
      user_id: string;
      blurhash: string;
      inappropriate_detected: boolean;
      processing_failed?: false;
    };

async function notifyIngest(payload: IngestPayload): Promise<void> {
  const route =
    payload.image_type === 'picture'
      ? 'pictures/ingest'
      : 'settings/profile/ingest';

  await axios
    .post(`${process.env.SIMPICTURES_BASE_API_ROUTE}/${route}`, payload, {
      headers: { 'X-API-KEY': process.env.INTERNAL_API_KEY },
    })
    .catch((e) => {
      throw new Error(
        `Ingest POST failed: ${e.response?.status} ${JSON.stringify(e.response?.data)}`,
      );
    });
}

async function addWatermark(payload: WatermarkPayload): Promise<void> {
  const { image, x, y, scale, opacity, variant } = payload;

  console.log(`Applying watermark to picture ${image}`);

  const cdnKey = `pictures/v2/${image}/full.jpg`;
  const { buffer: fullJpeg } = await s3Get('simpictures-cdn', cdnKey);

  const { width, height } = await sharp(fullJpeg).metadata();
  if (!width || !height) {
    throw new Error(`Could not read dimensions for ${cdnKey}`);
  }

  const watermarked = await applyWatermarkWithConfig(fullJpeg, width, height, {
    x,
    y,
    scale,
    opacity,
    variant,
  });

  await Promise.all([
    s3Upload('simpictures-cdn', cdnKey, watermarked, 'image/jpeg'),
    s3Upload('simpictures-media', `${image}.jpg`, watermarked, 'image/jpeg'),
  ]);

  if (process.env.CLOUDFRONT_CDN_DISTRIBUTION_ID) {
    const cf = new CloudFrontClient({ region: process.env.AWS_REGION });
    await cf.send(new CreateInvalidationCommand({
      DistributionId: process.env.CLOUDFRONT_CDN_DISTRIBUTION_ID,
      InvalidationBatch: {
        CallerReference: `watermark-${image}-${Date.now()}`,
        Paths: { Quantity: 1, Items: [`/pictures/v2/${image}/full.jpg`] },
      },
    }));
  }

  console.log(`Done: watermark applied to ${image}`);
}

async function optimize(record: S3Event['Records'][number]): Promise<void> {
  const sourceBucket = record.s3.bucket.name;
  const sourceKey = decodeURIComponent(
    record.s3.object.key.replace(/\+/g, ' '),
  );

  console.log(`Processing s3://${sourceBucket}/${sourceKey}`);

  const { buffer: inputBuffer, s3Object } = await s3Get(
    sourceBucket,
    sourceKey,
  );

  const metadata = (s3Object.Metadata ?? {}) as S3ObjectMetadata;

  if (metadata.process !== 'true') {
    console.log(`Skipping ${sourceKey}: missing process flag in metadata`);
    return;
  }

  // Extract key metadata early so it's available in error paths
  const imageKey = metadata['image-key'];
  const userId = metadata['user-id'];

  const rawImageType = metadata['image-type'];
  if (!isImageType(rawImageType)) {
    throw new Error(`Invalid image-type metadata: ${rawImageType}`);
  }
  const imageType: ImageType = rawImageType;

  // Validate image format before any processing
  try {
    validateMagicBytes(inputBuffer);
  } catch (e) {
    await s3Delete(sourceBucket, sourceKey);
    console.warn(`Skipping ${sourceKey}: ${(e as Error).message}`);
    await notifyIngest({
      image_key: imageKey,
      image_type: imageType,
      user_id: userId,
      processing_failed: true,
      failure_reason: 'invalid_format',
    });
    return;
  }

  const rawCrop = metadata['crop'];
  if (!rawCrop) {
    throw new Error(`Missing x-amz-meta-crop metadata on ${sourceKey}`);
  }

  const cropData: CropArea = JSON.parse(rawCrop);

  // Crop
  const cropped = sharp(inputBuffer).extract({
    left: cropData.x,
    top: cropData.y,
    width: cropData.width,
    height: cropData.height,
  });

  // Resolve target sizes from ratio
  const sizeInfo = getRatioInfo(cropData.width / cropData.height);
  const { full, low } = sizeInfo.sizes;

  const [fullJpeg, lowWebp, { data: rawPixels, info: rawInfo }] =
    await Promise.all([
      // Full-size JPEG
      cropped
        .clone()
        .resize(full.width, full.height, {
          fit: 'cover',
          kernel: 'lanczos3',
          fastShrinkOnLoad: false,
        })
        .jpeg({ quality: 100, chromaSubsampling: '4:4:4' })
        .toBuffer(),

      // Low-size WebP
      cropped
        .clone()
        .resize(low.width, low.height, {
          fit: 'cover',
          kernel: 'lanczos3',
          fastShrinkOnLoad: false,
        })
        .webp({ quality: 100 })
        .toBuffer(),

      // Raw RGBA pixels for blurhash
      cropped
        .clone()
        .resize(low.width, low.height, {
          fit: 'cover',
          kernel: 'lanczos3',
          fastShrinkOnLoad: false,
        })
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true }),
    ]);

  const inappropriateDetected = await analyzeImageForModeration(fullJpeg);

  console.log(inappropriateDetected);

  const cdnPaths: Record<ImageType, Record<'small' | 'full', string>> = {
    picture: {
      full: `pictures/v2/${imageKey}/full.jpg`,
      small: `pictures/v2/${imageKey}/small.webp`,
    },
    avatar: {
      full: `avatars/v2/${imageKey}/full.jpg`,
      small: `avatars/v2/${imageKey}/small.webp`,
    },
    banner: {
      full: `banners/v2/${imageKey}/full.jpg`,
      small: `banners/v2/${imageKey}/small.webp`,
    },
  };

  const uploadPaths: Record<ImageType, string> = {
    picture: `pictures/v2/${imageKey}.jpg`,
    avatar: `avatars/v2/${imageKey}.jpg`,
    banner: `banners/v2/${imageKey}.jpg`,
  };

  const legacyBuckets: Record<ImageType, string> = {
    picture: 'simpictures-media',
    avatar: 'simpictures-pfp',
    banner: 'simpictures-banner',
  };

  // Upload both versions + legacy bucket for backwards compatibility
  await Promise.all([
    s3Upload(
      'simpictures-uploads',
      uploadPaths[imageType],
      fullJpeg,
      'image/jpeg',
      {
        process: 'false', // IMPORTANT: keep it false!! Otherwise it will trigger an infinite loop of lambda functions
        'image-key': imageKey,
        'image-type': imageType,
      },
    ),
    s3Upload(
      'simpictures-cdn',
      cdnPaths[imageType].full,
      fullJpeg,
      'image/jpeg',
    ),
    s3Upload(
      'simpictures-cdn',
      cdnPaths[imageType].small,
      lowWebp,
      'image/webp',
    ),
    s3Upload(
      legacyBuckets[imageType],
      `${imageKey}.jpg`,
      fullJpeg,
      'image/jpeg',
    ),
  ]);

  const blurHash = encode(
    new Uint8ClampedArray(
      rawPixels.buffer,
      rawPixels.byteOffset,
      rawPixels.byteLength,
    ),
    rawInfo.width,
    rawInfo.height,
    4,
    4,
  );

  if (imageType === 'picture') {
    const accentColor = getAccentColor(rawPixels);
    await notifyIngest({
      image_key: imageKey,
      image_type: 'picture',
      blurhash: blurHash,
      inappropriate_detected: inappropriateDetected,
      accent_color: accentColor,
    });
  } else {
    await notifyIngest({
      image_key: imageKey,
      image_type: imageType,
      user_id: userId,
      blurhash: blurHash,
      inappropriate_detected: inappropriateDetected,
    });
  }

  console.log(
    `Done: uploaded ${imageKey}/full.jpg (${full.width}x${full.height}) ` +
      `and ${imageKey}/low.webp (${low.width}x${low.height})`,
  );
}
