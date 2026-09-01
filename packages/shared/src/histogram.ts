// Tonal histogram of a picture, tallied by the image-process lambda and stored
// on the picture row. One count per 0-255 level for each colour channel plus a
// Rec. 709 weighted luminance channel. The viewer derives the combined RGB
// tally and all distribution statistics from these bins.

export const HISTOGRAM_LEVELS = 256;

// Rec. 709 luminance weights.
export const LUMINANCE_WEIGHTS = [0.2126, 0.7152, 0.0722] as const;

/** Per-channel level bins. Each array holds exactly HISTOGRAM_LEVELS counts. */
export type HistogramBins = {
  red: number[];
  green: number[];
  blue: number[];
  luminance: number[];
};
