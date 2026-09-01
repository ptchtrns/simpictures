// Plot data derived from a picture's stored tonal histogram. The image-process
// lambda tallies one bin per 0-255 level for red, green, blue and Rec. 709
// luminance (see @simpictures/shared); here those bins are coerced to
// fixed-length arrays, the combined RGB tally is summed level-wise, and each
// channel's peak found to scale the minimal plot.

import { HISTOGRAM_LEVELS, type HistogramBins } from '@simpictures/shared';

export { HISTOGRAM_LEVELS };
export type { HistogramBins };

/** Channels that hold their own bins. */
export type HistogramDataChannel =
  'red' | 'green' | 'blue' | 'luminance' | 'rgb';

/** Channels a viewer can select. `colors` overlays red, green and blue. */
export type HistogramChannel = HistogramDataChannel | 'colors';

export const histogramChannels: {
  value: HistogramChannel;
  label: string;
}[] = [
  { value: 'colors', label: 'Colors' },
  { value: 'red', label: 'Red' },
  { value: 'green', label: 'Green' },
  { value: 'blue', label: 'Blue' },
  { value: 'luminance', label: 'Luminance' },
  { value: 'rgb', label: 'RGB' },
];

export type HistogramDataBins = Record<HistogramDataChannel, Uint32Array>;
export type HistogramStat = Record<HistogramDataChannel, number>;

export interface HistogramData {
  bins: HistogramDataBins;
  /** Tallest bin per channel, used to scale the plot. */
  max: HistogramStat;
}

const maxBin = (bins: Uint32Array) =>
  bins.reduce((max, bin) => Math.max(max, bin), 0);

/** Coerce a stored bin array to the fixed-length typed array the plot uses. */
const toBinArray = (values: number[] | undefined): Uint32Array => {
  const out = new Uint32Array(HISTOGRAM_LEVELS);
  if (values) out.set(values.slice(0, HISTOGRAM_LEVELS));
  return out;
};

/**
 * Build the plot data from a picture's stored histogram. The combined RGB tally
 * is the level-wise sum of the three colour channels.
 */
export const histogramFromBins = (stored: HistogramBins): HistogramData => {
  const red = toBinArray(stored.red);
  const green = toBinArray(stored.green);
  const blue = toBinArray(stored.blue);
  const luminance = toBinArray(stored.luminance);
  const rgb = new Uint32Array(HISTOGRAM_LEVELS);
  for (let level = 0; level < HISTOGRAM_LEVELS; level++) {
    rgb[level] = red[level] + green[level] + blue[level];
  }

  const bins: HistogramDataBins = { red, green, blue, luminance, rgb };
  return {
    bins,
    max: {
      red: maxBin(red),
      green: maxBin(green),
      blue: maxBin(blue),
      luminance: maxBin(luminance),
      rgb: maxBin(rgb),
    },
  };
};
