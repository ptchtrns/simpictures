import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import {
  CloudFrontClient,
  CreateInvalidationCommand,
} from '@aws-sdk/client-cloudfront';
import type { WatermarkPayload } from './types';
import { s3Get, s3Upload } from './s3Operations';
import { getConfig, getBaseApiUrl } from './config';

async function notifyWatermarkIngest(image: string): Promise<void> {
  const config = await getConfig();
  const res = await fetch(
    `${getBaseApiUrl(config.applicationEnvironment, config)}/pictures/watermark/ingest`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-KEY': config.ingestKey,
      },
      body: JSON.stringify({ image_key: image }),
    },
  );
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new Error(
      `Watermark ingest POST failed: ${res.status} ${JSON.stringify(data)}`,
    );
  }
}

export async function applyWatermark(
  imageBuffer: Buffer,
  imageWidth: number,
  imageHeight: number,
  config: Omit<WatermarkPayload, 'image'>,
): Promise<Buffer> {
  const svgFile =
    config.variant === 'dark' ? 'watermark_dark.svg' : 'watermark_white.svg';
  const watermarkSvg = await readFile(join(__dirname, svgFile));

  const targetWidth = Math.min(
    imageWidth,
    Math.max(1, Math.round(imageWidth * (config.scale / 100))),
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

  const watermarkPng = await sharp(resized.data, {
    raw: {
      width: resized.info.width,
      height: resized.info.height,
      channels: 4,
    },
  })
    .png()
    .toBuffer();

  // x/y are percentages of image dimensions representing the watermark center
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
    .composite([{ input: watermarkPng, left, top }])
    .jpeg({ quality: 100, chromaSubsampling: '4:4:4' })
    .toBuffer();
}

export async function applyWatermarkToImage(
  payload: WatermarkPayload,
): Promise<void> {
  const { image, x, y, scale, opacity, variant } = payload;

  console.log(`Applying watermark to picture ${image}`);

  const cdnKey = `pictures/v2/${image}/full.jpg`;
  const { buffer: fullJpeg } = await s3Get('simpictures-cdn', cdnKey);

  const { width, height } = await sharp(fullJpeg).metadata();
  if (!width || !height)
    throw new Error(`Could not read dimensions for ${cdnKey}`);

  const watermarked = await applyWatermark(fullJpeg, width, height, {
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

  const config = await getConfig();

  if (config.cloudfrontDistributionId) {
    const cf = new CloudFrontClient({ region: process.env.AWS_REGION });
    await cf.send(
      new CreateInvalidationCommand({
        DistributionId: config.cloudfrontDistributionId,
        InvalidationBatch: {
          CallerReference: `watermark-${image}-${Date.now()}`,
          Paths: { Quantity: 1, Items: [`/pictures/v2/${image}/full.jpg`] },
        },
      }),
    );
    await cf.send(
      new CreateInvalidationCommand({
        DistributionId: 'E2NLHXE0AT83D2',
        InvalidationBatch: {
          CallerReference: `watermark-${image}-${Date.now()}-legacy`,
          Paths: { Quantity: 1, Items: [`/${image}.jpg`] },
        },
      }),
    );
  }

  await notifyWatermarkIngest(image);

  console.log(`Done: watermark applied to ${image}`);
}
