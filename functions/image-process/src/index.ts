import type { S3Event, S3Handler } from 'aws-lambda';
import sharp from 'sharp';
import { getRatioInfo } from '@simpictures/shared';
import type { CropData, S3ObjectMetadata } from './types';
import { s3Get, s3Upload } from './s3Operations';

const DESTINATION_BUCKET =
  process.env.DESTINATION_BUCKET ?? 'simpictures-images';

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

  console.log(metadata)

  if (metadata['process'] !== 'true') {
    console.log(`Skipping ${sourceKey}: missing process flag in metadata`);
    return;
  }

  const rawCrop = metadata['crop'];
  if (!rawCrop) {
    throw new Error(`Missing x-amz-meta-crop metadata on ${sourceKey}`);
  }

  const cropData: CropData = JSON.parse(rawCrop);

  console.log(cropData);

  return;

  // --- 2. Crop ---
  const cropped = sharp(inputBuffer).extract({
    left: area.x,
    top: area.y,
    width: area.width,
    height: area.height,
  });

  // --- 3. Resolve target sizes from ratio ---
  const sizeInfo = getRatioInfo(ratio);
  const { full, low } = sizeInfo.sizes;

  // --- 4. Produce outputs in parallel ---
  const destKeyBase = sourceKey.replace(/\.[^.]+$/, ''); // strip extension

  const [fullJpeg, lowWebp] = await Promise.all([
    // Full-size JPEG
    cropped
      .clone()
      .resize(full.width, full.height, { fit: 'fill' })
      .jpeg({ quality: 90, progressive: true })
      .toBuffer(),

    // Low-size WebP
    cropped
      .clone()
      .resize(low.width, low.height, { fit: 'fill' })
      .webp({ quality: 75 })
      .toBuffer(),
  ]);

  // --- 5. Upload both versions ---
  await Promise.all([
    s3Upload(DESTINATION_BUCKET, `${destKeyBase}_full.jpg`, fullJpeg, 'image/jpeg'),
    s3Upload(DESTINATION_BUCKET, `${destKeyBase}_low.webp`, lowWebp, 'image/webp'),
  ]);

  console.log(
    `Done: uploaded ${destKeyBase}_full.jpg (${full.width}x${full.height}) ` +
      `and ${destKeyBase}_low.webp (${low.width}x${low.height})`,
  );
}
