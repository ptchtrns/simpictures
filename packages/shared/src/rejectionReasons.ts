export const rejectionReasonGroups = [
  {
    id: 'general',
    label: 'General',
    column: 'left' as const,
    reasons: [
      {
        id: 'not-fs-screenshot',
        label: 'Not a flight simulator screenshot',
      },
      { id: 'duplicate', label: 'Duplicate' },
      { id: 'suspected-unoriginal', label: 'Suspected unoriginal content' },
      { id: 'inaccurate-metadata', label: 'Inaccurate metadata' },
      { id: 'intentionally-bad', label: 'Intentionally bad' },
      { id: 'pirated-content', label: 'Pirated content' },
      { id: 'ui-overlay', label: 'UI/overlay/watermark' },
      {
        id: 'livery-not-real',
        label: "Livery/registration doesn't exist in real life",
      },
      {
        id: 'airline-wrong-aircraft',
        label: "Airline doesn't operate this aircraft type",
      },
      {
        id: 'route-unrealistic',
        label: 'Route unrealistic for airline/aircraft',
      },
      {
        id: 'unsafe-operation',
        label: 'Aircraft not operated safely or within limits',
      },
      {
        id: 'unrealistic-config',
        label: 'Unrealistic aircraft configuration',
      },
      { id: 'overprocessed', label: 'Overprocessed' },
      { id: 'ai', label: 'AI generated or enhanced' },
      {
        id: 'community-guidelines',
        label: 'Community guidelines violation',
      },
      { id: 'sensitive-region', label: 'Sensitive region' },
      { id: 'wrong-category', label: 'Wrong category' },
      { id: 'no-category', label: 'No applicable category' },
      { id: 'addon-not-supported', label: 'Aircraft/addon not supported' },
    ],
  },
  {
    id: 'framing',
    label: 'Framing',
    column: 'right' as const,
    reasons: [
      { id: 'bad-composition', label: 'Bad composition or centering' },
      { id: 'cut-off', label: 'Cut off' },
      { id: 'too-far', label: 'Too far' },
      { id: 'fov-too-wide', label: 'FOV too wide' },
      { id: 'bad-leveling', label: 'Bad leveling' },
      { id: 'obstruction', label: 'Obstruction' },
    ],
  },
  {
    id: 'sharpness',
    label: 'Sharpness',
    column: 'right' as const,
    reasons: [
      { id: 'blurry-soft', label: 'Blurry/soft' },
      { id: 'oversharpened', label: 'Oversharpened' },
    ],
  },
  {
    id: 'lighting',
    label: 'Lighting',
    column: 'right' as const,
    reasons: [
      { id: 'backlit', label: 'Backlit' },
      { id: 'bad-lighting', label: 'Bad lighting' },
      { id: 'too-bright', label: 'Too bright/overexposed' },
      { id: 'too-dark', label: 'Too dark/underexposed' },
      { id: 'bad-contrast', label: 'Bad contrast' },
    ],
  },
  {
    id: 'quality',
    label: 'Quality',
    column: 'right' as const,
    reasons: [
      { id: 'bad-quality', label: 'Bad quality' },
      { id: 'bad-watermark', label: 'Bad watermark setting' },
      { id: 'low-graphics', label: 'Low graphics settings' },
      { id: 'low-quality-scenery', label: 'Low quality scenery' },
    ],
  },
] as const;

export type RejectionReasonGroup = (typeof rejectionReasonGroups)[number];
export type RejectionReasonId =
  (typeof rejectionReasonGroups)[number]['reasons'][number]['id'];
