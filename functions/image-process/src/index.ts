import type { S3Event, S3Handler } from 'aws-lambda';
import sharp from 'sharp';
import { getRatioInfo, isImageType } from '@simpictures/shared';
import type { ImageType } from '@simpictures/shared';
import type { CropArea, S3ObjectMetadata } from './types';
import { s3Get, s3Upload } from './s3Operations';
import { analyzeImageForModeration } from './rekognition';

export const handler: S3Handler = async (event: S3Event) => {
  await Promise.all(event.Records.map(processRecord));
};

async function processRecord(record: S3Event['Records'][number]): Promise<void> {
  const sourceBucket = record.s3.bucket.name;
  const sourceKey = decodeURIComponent(record.s3.object.key.replace(/\+/g, ' '));

  console.log(`Processing s3://${sourceBucket}/${sourceKey}`);

  // --- 1. Fetch object and metadata ---
  const { buffer: inputBuffer, s3Object } = await s3Get(sourceBucket, sourceKey);

  const metadata = (s3Object.Metadata ?? {}) as S3ObjectMetadata;

  if (metadata.process !== 'true') {
    console.log(`Skipping ${sourceKey}: missing process flag in metadata`);
    return;
  }

  const rawCrop = metadata['crop'];
  if (!rawCrop) {
    throw new Error(`Missing x-amz-meta-crop metadata on ${sourceKey}`);
  }

  const cropData: CropArea = JSON.parse(rawCrop);

  console.log(cropData);

  // --- 2. Crop ---
  const cropped = sharp(inputBuffer).extract({
    left: cropData.x,
    top: cropData.y,
    width: cropData.width,
    height: cropData.height,
  });

  // --- 3. Resolve target sizes from ratio ---
  const sizeInfo = getRatioInfo(cropData.width / cropData.height);
  const { full, low } = sizeInfo.sizes;

  // --- 4. Produce outputs in parallel ---
  const imageKey = metadata['image-key'];

  const rawImageType = metadata['image-type'];
  if (!isImageType(rawImageType)) {
    throw new Error(`Invalid image-type metadata: ${rawImageType}`);
  }
  const imageType: ImageType = rawImageType;

  const [fullJpeg, lowWebp] = await Promise.all([
    // Full-size JPEG
    cropped
      .clone()
      .resize(full.width, full.height, { fit: 'cover', kernel: 'lanczos3', fastShrinkOnLoad: false })
      .jpeg({ quality: 100, chromaSubsampling: '4:4:4' })
      .toBuffer(),

    // Low-size WebP
    cropped
      .clone()
      .resize(low.width, low.height, { fit: 'cover', kernel: 'lanczos3', fastShrinkOnLoad: false })
      .webp({ quality: 100 })
      .toBuffer(),
  ]);

  const inappropriateDetected = await analyzeImageForModeration(fullJpeg, {
    imageKey: imageKey,
    imageType,
  });

  console.log(inappropriateDetected);

  const cdnPaths: Record<ImageType, Record<'low' | 'full', string>> = {
    picture: {
      full: `pictures/v2/${imageKey}/full.jpg`,
      low:  `pictures/v2/${imageKey}/small.webp`,
    },
    avatar: {
      full: `users/avatars/v2/${imageKey}/full.jpg`,
      low:  `users/avatars/v2/${imageKey}/small.webp`,
    },
    banner: {
      full: `users/banners/v2/${imageKey}/full.jpg`,
      low:  `users/banners/v2/${imageKey}/small.webp`,
    },
  };

  const uploadPaths: Record<ImageType, string> = {
    picture: `pictures/v2/${imageKey}.jpg`,
    avatar:  `users/avatars/v2/${imageKey}.jpg`,
    banner:  `users/banners/v2/${imageKey}.jpg`,
  };

  // --- 5. Upload both versions ---
  await Promise.all([
    s3Upload('simpictures-uploads', uploadPaths[imageType], fullJpeg, 'image/jpeg', {
      'process': 'false', // IMPORTANT: keep it false!! Otherwise it will trigger an infinite loop of lambda functions
      'image-key': imageKey,
      'image-type': imageType,
    }),
    s3Upload('simpictures-cdn', cdnPaths[imageType].full, fullJpeg, 'image/jpeg'),
    s3Upload('simpictures-cdn', cdnPaths[imageType].low, lowWebp, 'image/webp'),
  ]);

  console.log(
    `Done: uploaded ${imageKey}_full.jpg (${full.width}x${full.height}) ` +
      `and ${imageKey}_low.webp (${low.width}x${low.height})`,
  );
}
