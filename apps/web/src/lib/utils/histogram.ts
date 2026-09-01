// Distribution statistics derived from a picture's stored tonal histogram.
// The image-process lambda tallies one bin per 0-255 level for red, green, blue
// and Rec. 709 luminance (see @simpictures/shared); here the combined RGB tally
// and the usual statistics photo editors show are derived from those bins.
//
// Thanks to https://github.com/zackee12/photo-histogram for the approach.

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
  /** Number of samples tallied. RGB counts every pixel three times. */
  count: HistogramStat;
  /** Tallest bin, used to scale the plot. */
  max: HistogramStat;
  mean: HistogramStat;
  median: HistogramStat;
  mode: HistogramStat;
  stddev: HistogramStat;
}

const sumBins = (bins: Uint32Array) =>
  bins.reduce((total, bin) => total + bin, 0);

const maxBin = (bins: Uint32Array) =>
  bins.reduce((max, bin) => Math.max(max, bin), 0);

const mean = (bins: Uint32Array) => {
  let count = 0;
  let sum = 0;
  for (let level = 0; level < bins.length; level++) {
    count += bins[level];
    sum += level * bins[level];
  }
  return count === 0 ? 0 : sum / count;
};

/** Level at which the cumulative count reaches the middle of the distribution. */
const median = (bins: Uint32Array) => {
  const total = sumBins(bins);
  if (total === 0) return 0;
  const middle = Math.ceil(total / 2);
  let count = 0;
  for (let level = 0; level < bins.length; level++) {
    count += bins[level];
    if (count >= middle) return level;
  }
  return bins.length - 1;
};

/** Most populated level. */
const mode = (bins: Uint32Array) => {
  let max = 0;
  let modeLevel = 0;
  for (let level = 0; level < bins.length; level++) {
    if (bins[level] > max) {
      max = bins[level];
      modeLevel = level;
    }
  }
  return modeLevel;
};

const stddev = (bins: Uint32Array) => {
  const average = mean(bins);
  let count = 0;
  let sum = 0;
  for (let level = 0; level < bins.length; level++) {
    count += bins[level];
    sum += bins[level] * (level - average) ** 2;
  }
  return count === 0 ? 0 : Math.sqrt(sum / count);
};

const mapChannels = (
  bins: HistogramDataBins,
  fn: (bins: Uint32Array) => number,
): HistogramStat => ({
  red: fn(bins.red),
  green: fn(bins.green),
  blue: fn(bins.blue),
  luminance: fn(bins.luminance),
  rgb: fn(bins.rgb),
});

/** Coerce a stored bin array to the fixed-length typed array the stats use. */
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
  const pixelCount = sumBins(red);

  return {
    bins,
    count: {
      red: pixelCount,
      green: pixelCount,
      blue: pixelCount,
      luminance: pixelCount,
      rgb: pixelCount * 3,
    },
    max: mapChannels(bins, maxBin),
    mean: mapChannels(bins, mean),
    median: mapChannels(bins, median),
    mode: mapChannels(bins, mode),
    stddev: mapChannels(bins, stddev),
  };
};

/** Total count across an inclusive range of levels. */
export const countLevels = (bins: Uint32Array, from: number, to: number) => {
  let count = 0;
  for (let level = from; level <= to; level++) count += bins[level];
  return count;
};
