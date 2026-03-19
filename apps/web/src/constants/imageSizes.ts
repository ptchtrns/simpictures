export type RatioString = `${number}/${number}`;
type Size = { width: number; height: number };
type SizeSet = { full: Size; low: Size };
type SizeInfo = {
  ratio: RatioString;
  ratioValue: number;
  sizes: SizeSet;
  description: string;
};

const ratioTable: SizeInfo[] = [
  {
    ratio: '64/27', // about 21.33/9
    ratioValue: parseRatio('64/27'),
    sizes: {
      full: { width: 2560, height: 1080 },
      low: { width: 640, height: 270 },
    },
    description:
      'Deprecated. Ultra-wide cinematic format for wide panoramic images. Another way to call it is 21/9.',
  },
  {
    ratio: '16/9',
    ratioValue: parseRatio('16/9'),
    sizes: {
      full: { width: 1920, height: 1080 },
      low: { width: 480, height: 270 },
    },
    description: 'Standard widescreen format.',
  },
  {
    ratio: '16/10',
    ratioValue: parseRatio('16/10'),
    sizes: {
      full: { width: 1920, height: 1200 },
      low: { width: 480, height: 300 },
    },
    description: 'Widescreen format, slightly taller than 16:9.',
  },
  {
    ratio: '3/2',
    ratioValue: parseRatio('3/2'),
    sizes: {
      full: { width: 3000, height: 2000 },
      low: { width: 750, height: 500 },
    },
    description: 'Classic photography format.',
  },
  {
    ratio: '5/2',
    ratioValue: parseRatio('5/2'),
    sizes: {
      full: { width: 3000, height: 1200 },
      low: { width: 750, height: 300 },
    },
    description: 'Format suitable for profile banner.',
  },
  {
    ratio: '1/1',
    ratioValue: parseRatio('1/1'),
    sizes: {
      full: { width: 500, height: 500 },
      low: { width: 250, height: 250 },
    },
    description: 'Square format for profile pictures.',
  },
  {
    ratio: '1220/630',
    ratioValue: parseRatio('1220/630'),
    sizes: {
      full: { width: 1220, height: 630 },
      low: { width: 610, height: 315 },
    },
    description:
      'Blog post format, wide enough for headers and content previews.',
  },
];

function parseRatio(ratio: RatioString): number {
  const [w, h] = ratio.split('/').map(Number);

  if (!Number.isFinite(w) || !Number.isFinite(h) || h === 0) {
    throw new Error(`Invalid ratio: ${ratio}`);
  }

  return w / h;
}

export function getRatioInfo(target: number | RatioString): SizeInfo {
  // 1. If a ratio string is provided, try exact match first (best case)
  if (typeof target === 'string') {
    const exact = ratioTable.find((r) => r.ratio === target);
    if (exact) return exact;
  }

  // 2. Normalize to numeric value
  const targetValue = typeof target === 'number' ? target : parseRatio(target);

  // 3. Find closest numeric ratio
  let closest = ratioTable[0];
  let minDiff = Math.abs(targetValue - closest.ratioValue);

  for (const entry of ratioTable) {
    const diff = Math.abs(targetValue - entry.ratioValue);
    if (diff < minDiff) {
      closest = entry;
      minDiff = diff;
    }
  }

  return closest;
}
