// Tinted border and background of a decided item, e.g. a highlight vote or
// a screening.
export const decisionTint = {
  positive:
    'border border-sp-green-300! bg-linear-to-br from-sp-green-400/20 via-transparent to-transparent',
  negative:
    'border border-sp-red-300! bg-linear-to-br from-sp-red-400/20 via-transparent to-transparent',
  neutral:
    'border border-sp-gold-400! bg-linear-to-br from-sp-gold-400/20 via-transparent to-transparent',
} as const;
