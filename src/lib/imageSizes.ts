type Size = { width: number; height: number };
type SizeSet = { full: Size; low: Size };

const ratioTable: { ratio: number; sizes: SizeSet }[] = [
  { 
    ratio: 64 / 27,
    sizes: { full: { width: 2560, height: 1080 }, low: { width: 640, height: 270 } }
  },
  { 
    ratio: 21 / 9,
    sizes: { full: { width: 2560, height: 1080 }, low: { width: 640, height: 270 } }
  },
  { 
    ratio: 16 / 9,
    sizes: { full: { width: 1920, height: 1080 }, low: { width: 480, height: 270 } }
  },
  { 
    ratio: 16 / 10,
    sizes: { full: { width: 1920, height: 1200 }, low: { width: 480, height: 300 } }
  },
  { 
    ratio: 3 / 2,
    sizes: { full: { width: 3000, height: 2000 }, low: { width: 750, height: 500 } }
  },
  { 
    ratio: 1 / 1,
    sizes: { full: { width: 500, height: 500 }, low: { width: 250, height: 250 } }
  },
  { 
    ratio: 2.5,
    sizes: { full: { width: 3000, height: 1200 }, low: { width: 750, height: 300 } }
  },
  { 
    ratio: 3.0476190476190474,
    sizes: { full: { width: 1920, height: 630 }, low: { width: 480, height: 158 } }
  }
];

function normalizeRatio(input: string): number {
  if (input.includes("/")) {
    const [a, b] = input.split("/").map(Number);
    return a / b;
  }
  return Number(input);
}

export function imageSizes(ratio: string): SizeSet {
  const inputRatio = normalizeRatio(ratio);
  const tolerance = 0.01;

  for (const entry of ratioTable) {
    if (Math.abs(entry.ratio - inputRatio) < tolerance) {
      return entry.sizes;
    }
  }

  return { full: { width: 0, height: 0 }, low: { width: 0, height: 0 } };
}
