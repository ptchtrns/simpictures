import { S3Client, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import type { S3Event, S3Handler } from 'aws-lambda';
import sharp from 'sharp';
import { getRatioInfo } from '@simpictures/shared';
import type { CropData, S3ObjectMetadata } from './types';

const s3 = new S3Client({ region: process.env.AWS_REGION ?? 'us-east-1' });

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
  const getResult = await s3.send(
    new GetObjectCommand({ Bucket: sourceBucket, Key: sourceKey }),
  );

  const metadata = (getResult.Metadata ?? {}) as S3ObjectMetadata;

  if (metadata['x-amz-meta-process'] !== 'true') {
    console.log(`Skipping ${sourceKey}: missing process flag in metadata`);
    return;
  }

  const rawCrop = metadata['x-amz-meta-crop'];
  if (!rawCrop) {
    throw new Error(`Missing x-amz-meta-crop metadata on ${sourceKey}`);
  }

  const cropData: CropData = JSON.parse(rawCrop);
  const { area, ratio } = cropData;

  // --- 2. Read image bytes ---
  if (!getResult.Body) {
    throw new Error(`Empty body for ${sourceKey}`);
  }
  const inputBuffer = Buffer.from(await getResult.Body.transformToByteArray());

  // --- 3. Crop ---
  const cropped = sharp(inputBuffer).extract({
    left: area.x,
    top: area.y,
    width: area.width,
    height: area.height,
  });

  // --- 4. Resolve target sizes from ratio ---
  const sizeInfo = getRatioInfo(ratio);
  const { full, low } = sizeInfo.sizes;

  // --- 5. Produce outputs in parallel ---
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

  // --- 6. Upload both versions ---
  await Promise.all([
    s3.send(
      new PutObjectCommand({
        Bucket: DESTINATION_BUCKET,
        Key: `${destKeyBase}_full.jpg`,
        Body: fullJpeg,
        ContentType: 'image/jpeg',
      }),
    ),
    s3.send(
      new PutObjectCommand({
        Bucket: DESTINATION_BUCKET,
        Key: `${destKeyBase}_low.webp`,
        Body: lowWebp,
        ContentType: 'image/webp',
      }),
    ),
  ]);

  console.log(
    `Done: uploaded ${destKeyBase}_full.jpg (${full.width}x${full.height}) ` +
      `and ${destKeyBase}_low.webp (${low.width}x${low.height})`,
  );
}
