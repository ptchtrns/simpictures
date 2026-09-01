// Histogram computation over raw image pixels. Mirrors what photo editors show:
// one bin per 0-255 level for each colour channel, a combined RGB tally, a
// weighted luminance channel, and the usual distribution statistics.
//
// Thanks to https://github.com/zackee12/photo-histogram for the approach.

export const HISTOGRAM_LEVELS = 256;

// Rec. 709 luminance weights.
export const LUMINANCE_WEIGHTS = [0.2126, 0.7152, 0.0722] as const;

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

export type HistogramBins = Record<HistogramDataChannel, Uint32Array>;
export type HistogramStat = Record<HistogramDataChannel, number>;

export interface HistogramData {
  bins: HistogramBins;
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
  bins: HistogramBins,
  fn: (bins: Uint32Array) => number,
): HistogramStat => ({
  red: fn(bins.red),
  green: fn(bins.green),
  blue: fn(bins.blue),
  luminance: fn(bins.luminance),
  rgb: fn(bins.rgb),
});

/**
 * Tally pixel data into per-channel bins and derive statistics from them.
 * Alpha is ignored, matching how photo editors histogram a flattened image.
 */
export const computeHistogram = (
  imageData: ImageData,
  luminanceWeights: readonly [number, number, number] = LUMINANCE_WEIGHTS,
): HistogramData => {
  const bins: HistogramBins = {
    red: new Uint32Array(HISTOGRAM_LEVELS),
    green: new Uint32Array(HISTOGRAM_LEVELS),
    blue: new Uint32Array(HISTOGRAM_LEVELS),
    luminance: new Uint32Array(HISTOGRAM_LEVELS),
    rgb: new Uint32Array(HISTOGRAM_LEVELS),
  };

  const [redWeight, greenWeight, blueWeight] = luminanceWeights;
  const pixels = imageData.data;

  for (let i = 0; i < pixels.length; i += 4) {
    const red = pixels[i];
    const green = pixels[i + 1];
    const blue = pixels[i + 2];
    const luminance =
      (redWeight * red + greenWeight * green + blueWeight * blue) | 0;

    bins.red[red]++;
    bins.green[green]++;
    bins.blue[blue]++;
    bins.luminance[luminance]++;
    bins.rgb[red]++;
    bins.rgb[green]++;
    bins.rgb[blue]++;
  }

  const pixelCount = pixels.length / 4;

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
