import type { S3Event } from 'aws-lambda';
import sharp from 'sharp';
import { encode } from 'blurhash';
import { getRatioInfo, isImageType } from '@simpictures/shared';
import type { ImageType } from '@simpictures/shared';
import type {
  CropArea,
  IngestPayload,
  S3ObjectMetadata,
  TranscodeResult,
} from './types';
import { s3Delete, s3Get, s3Upload } from './s3Operations';
import { analyzeImageForModeration } from './rekognition';
import { detectAiSignals } from './detectAiSignals';
import getAccentColor from './getAccentColor';
import { getHistogram } from './getHistogram';
import { validateMagicBytes } from './validateMagicBytes';
import { getConfig, getBaseApiUrl } from './config';

async function notifyIngest(
  payload: IngestPayload,
  environment: string,
): Promise<void> {
  const config = await getConfig();
  const route =
    payload.image_type === 'picture'
      ? 'pictures/ingest'
      : 'settings/profile/ingest';
  const res = await fetch(`${getBaseApiUrl(environment, config)}/${route}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-KEY': config.ingestKey,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new Error(
      `Ingest POST failed: ${res.status} ${JSON.stringify(data)}`,
    );
  }
}

async function transcodeImage(
  inputBuffer: Buffer,
  cropData: CropArea,
  sizes: {
    full: { width: number; height: number };
    low: { width: number; height: number };
  },
): Promise<TranscodeResult> {
  const cropped = sharp(inputBuffer).rotate().extract({
    left: cropData.x,
    top: cropData.y,
    width: cropData.width,
    height: cropData.height,
  });

  const resizeOptions = {
    fit: 'cover' as const,
    kernel: 'lanczos3' as const,
    fastShrinkOnLoad: false,
  };

  const [fullJpeg, lowWebp, { data: rawPixels, info: rawInfo }] =
    await Promise.all([
      cropped
        .clone()
        .resize(sizes.full.width, sizes.full.height, resizeOptions)
        .jpeg({ quality: 95, chromaSubsampling: '4:4:4' })
        .toBuffer(),
      cropped
        .clone()
        .resize(sizes.low.width, sizes.low.height, resizeOptions)
        .webp({ quality: 85, effort: 6 })
        .toBuffer(),
      cropped
        .clone()
        .resize(sizes.low.width, sizes.low.height, resizeOptions)
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true }),
    ]);

  return { fullJpeg, lowWebp, rawPixels, rawInfo };
}

async function uploadProcessedImages(
  imageType: ImageType,
  imageKey: string,
  fullJpeg: Buffer,
  lowWebp: Buffer,
  sourceBucket: string,
  sourceKey: string,
): Promise<void> {
  const cdnPaths: Record<ImageType, { full: string; small: string }> = {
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

  await Promise.all([
    s3Upload(
      'simpictures-processed',
      uploadPaths[imageType],
      fullJpeg,
      'image/jpeg',
      {
        process: 'false', // prevents infinite lambda trigger loop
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
    s3Delete(sourceBucket, sourceKey),
  ]);
}

export async function optimize(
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

  const config = await getConfig();
  const environment = metadata['environment'];

  if (environment !== config.applicationEnvironment) {
    console.log(
      `Skipping ${sourceKey}: environment mismatch (got "${environment}", expected "${config.applicationEnvironment}")`,
    );
    return;
  }

  const imageKey = metadata['image-key'];
  const userId = metadata['user-id'];
  const rawImageType = metadata['image-type'];

  if (!isImageType(rawImageType))
    throw new Error(`Invalid image-type metadata: ${rawImageType}`);
  const imageType: ImageType = rawImageType;

  try {
    validateMagicBytes(inputBuffer);
  } catch (e) {
    await s3Delete(sourceBucket, sourceKey);
    console.warn(`Skipping ${sourceKey}: ${(e as Error).message}`);
    await notifyIngest(
      {
        image_key: imageKey,
        image_type: imageType,
        user_id: userId,
        processing_failed: true,
        failure_reason: 'invalid_format',
      },
      environment,
    );
    return;
  }

  if (!metadata['crop'])
    throw new Error(`Missing x-amz-meta-crop metadata on ${sourceKey}`);
  const cropData: CropArea = JSON.parse(metadata['crop']);

  const { full, low } = getRatioInfo(cropData.width / cropData.height).sizes;
  const { fullJpeg, lowWebp, rawPixels, rawInfo } = await transcodeImage(
    inputBuffer,
    cropData,
    { full, low },
  );

  const inappropriateDetected = await analyzeImageForModeration(fullJpeg);

  await uploadProcessedImages(
    imageType,
    imageKey,
    fullJpeg,
    lowWebp,
    sourceBucket,
    sourceKey,
  );

  const blurhash = encode(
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
    const histogram = await getHistogram(fullJpeg);
    // Transcoding drops metadata, so provenance is read from the original.
    const aiSignals = detectAiSignals(inputBuffer);
    await notifyIngest(
      {
        image_key: imageKey,
        image_type: 'picture',
        blurhash,
        inappropriate_detected: inappropriateDetected,
        accent_color: accentColor,
        histogram,
        ai_signals: aiSignals,
      },
      environment,
    );
  } else {
    await notifyIngest(
      {
        image_key: imageKey,
        image_type: imageType,
        user_id: userId,
        blurhash,
        inappropriate_detected: inappropriateDetected,
      },
      environment,
    );
  }

  console.log(
    `Done: ${imageKey} — full=${full.width}x${full.height}, small=${low.width}x${low.height}`,
  );
}
