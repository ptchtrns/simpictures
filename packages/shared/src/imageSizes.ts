export const IMAGE_TYPES = ['picture', 'avatar', 'banner'] as const;
export type ImageType = (typeof IMAGE_TYPES)[number];

export function isImageType(value: string): value is ImageType {
  return (IMAGE_TYPES as readonly string[]).includes(value);
}

export type RatioString = `${number}/${number}`;

export type Size = { width: number; height: number };
export type SizeSet = { full: Size; low: Size };
export type SizeInfo = {
  ratio: RatioString;
  ratioValue: number;
  sizes: SizeSet;
  description: string;
};

function parseRatio(ratio: RatioString): number {
  const [w, h] = ratio.split('/').map(Number);

  if (!Number.isFinite(w) || !Number.isFinite(h) || h === 0) {
    throw new Error(`Invalid ratio: ${ratio}`);
  }

  return w / h;
}

const ratioTable: SizeInfo[] = [
  {
    ratio: '64/27',
    ratioValue: parseRatio('64/27'),
    sizes: {
      full: { width: 2560, height: 1080 },
      low: { width: 768, height: 324 },
    },
    description:
      'Deprecated. Ultra-wide cinematic format for wide panoramic images. Another way to call it is 21/9.',
  },
  {
    ratio: '16/9',
    ratioValue: parseRatio('16/9'),
    sizes: {
      full: { width: 1920, height: 1080 },
      low: { width: 640, height: 360 },
    },
    description: 'Standard widescreen format.',
  },
  {
    ratio: '16/10',
    ratioValue: parseRatio('16/10'),
    sizes: {
      full: { width: 1920, height: 1200 },
      low: { width: 600, height: 375 },
    },
    description: 'Widescreen format, slightly taller than 16:9.',
  },
  {
    ratio: '3/2',
    ratioValue: parseRatio('3/2'),
    sizes: {
      full: { width: 3000, height: 2000 },
      low: { width: 900, height: 600 },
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
      low: { width: 150, height: 150 },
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

export const allowedRatios: Record<ImageType, RatioString[]> = {
  picture: ['16/9', '16/10', '3/2'],
  avatar: ['1/1'],
  banner: ['5/2'],
};

export function isAllowedRatio(imageType: ImageType, ratio: number): boolean {
  return allowedRatios[imageType].some(
    (r) => Math.abs(parseRatio(r) - ratio) < 0.01,
  );
}

export function getRatioInfo(target: number | RatioString): SizeInfo {
  if (typeof target === 'string') {
    const exact = ratioTable.find((r) => r.ratio === target);
    if (exact) return exact;
  }

  const targetValue = typeof target === 'number' ? target : parseRatio(target);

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

