import sharp from 'sharp';
import {
  HISTOGRAM_LEVELS,
  LUMINANCE_WEIGHTS,
  type HistogramBins,
} from '@simpictures/shared';

/**
 * Tally the processed picture's pixels into per-channel 0-255 bins. Alpha is
 * ignored, matching how photo editors histogram a flattened image. Read from
 * the full-size JPEG so the counts reflect the file the author downloads.
 */
export async function getHistogram(fullJpeg: Buffer): Promise<HistogramBins> {
  const { data, info } = await sharp(fullJpeg)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const red = new Array<number>(HISTOGRAM_LEVELS).fill(0);
  const green = new Array<number>(HISTOGRAM_LEVELS).fill(0);
  const blue = new Array<number>(HISTOGRAM_LEVELS).fill(0);
  const luminance = new Array<number>(HISTOGRAM_LEVELS).fill(0);

  const [rWeight, gWeight, bWeight] = LUMINANCE_WEIGHTS;
  const stride = info.channels;

  for (let i = 0; i < data.length; i += stride) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    red[r]++;
    green[g]++;
    blue[b]++;
    luminance[(rWeight * r + gWeight * g + bWeight * b) | 0]++;
  }

  return { red, green, blue, luminance };
}
