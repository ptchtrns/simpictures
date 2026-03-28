import type { S3Event, S3Handler } from 'aws-lambda';
import sharp from 'sharp';
import { getRatioInfo, isImageType } from '@simpictures/shared';
import type { ImageType } from '@simpictures/shared';
import type { CropArea, S3ObjectMetadata } from './types';
import { s3Delete, s3Get, s3Upload } from './s3Operations';
import { analyzeImageForModeration } from './rekognition';
import axios from 'axios';
import { encode } from 'blurhash';
import getAccentColor from './getAccentColor';
import { validateMagicBytes } from './validateMagicBytes';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

async function applyWatermark(imageBuffer: Buffer, imageWidth: number, imageHeight: number): Promise<Buffer> {
  const watermarkSvg = await readFile(join(__dirname, 'watermark_white.svg'));

  const resized = await sharp(watermarkSvg)
    .resize(Math.round(imageWidth * 0.1))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Multiply alpha channel by 0.2 for 20% opacity
  for (let i = 3; i < resized.data.length; i += 4) {
    resized.data[i] = Math.round(resized.data[i] * 0.2);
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

  const left = imageWidth - resized.info.width - Math.round(imageWidth * 0.01);
  const top = imageHeight - resized.info.height - Math.round(imageHeight * 0.01);

  return sharp(imageBuffer)
    .composite([{ input: watermark, left, top }])
    .jpeg({ quality: 100, chromaSubsampling: '4:4:4' })
    .toBuffer();
}

export const handler: S3Handler = async (event: S3Event) => {
  await Promise.all(event.Records.map(processRecord));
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
    .post(
      `${process.env.SIMPICTURES_BASE_API_ROUTE}/${route}`,
      payload,
      { headers: { 'X-API-KEY': process.env.INTERNAL_API_KEY } },
    )
    .catch((e) => {
      throw new Error(
        `Ingest POST failed: ${e.response?.status} ${JSON.stringify(e.response?.data)}`,
      );
    });
}

async function processRecord(
  record: S3Event['Records'][number],
): Promise<void> {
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

  console.log(cropData);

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

  // Watermark is applied after rekognition so the overlay doesn't affect moderation analysis
  const uploadFullJpeg =
    imageType === 'picture' ? await applyWatermark(fullJpeg, full.width, full.height) : fullJpeg;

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
      uploadFullJpeg,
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
