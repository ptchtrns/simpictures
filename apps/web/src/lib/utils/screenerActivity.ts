import type { ScreenerStatsRow } from '@/db/queries/screenerActivity';

// Days the activity statistics look back, counted with today
export const ACTIVITY_PERIODS = [7, 30, 90, 365] as const;

export type ActivityPeriod = (typeof ACTIVITY_PERIODS)[number];

export const DEFAULT_ACTIVITY_PERIOD: ActivityPeriod = 30;

export const ACTIVITY_PERIOD_LABELS: Record<ActivityPeriod, string> = {
  7: 'Last 7 days',
  30: 'Last 30 days',
  90: 'Last 90 days',
  365: 'Last year',
};

export function parseActivityPeriod(value: unknown): ActivityPeriod {
  const period = Number(value);
  return ACTIVITY_PERIODS.find((p) => p === period) ?? DEFAULT_ACTIVITY_PERIOD;
}

// A review faster than this is unlikely to have looked at the picture closely
export const QUICK_REVIEW_SECONDS = 10;

export const QUICK_REVIEW_LABEL = `Under ${QUICK_REVIEW_SECONDS} s`;

export const screenerActivityHref = (
  username: string,
  period: ActivityPeriod,
) =>
  `/moderation/activity/${encodeURIComponent(username)}${period === DEFAULT_ACTIVITY_PERIOD ? '' : `?period=${period}`}`;

export const SCREENER_ACTIONS = [
  'accept',
  'reject',
  'escalate',
  'skip',
  'edit',
] as const;

export type ScreenerAction = (typeof SCREENER_ACTIONS)[number];

// 'edit' is the Save button of the custom fields queue
export const SCREENER_ACTION_LABELS: Record<ScreenerAction, string> = {
  accept: 'Accept',
  reject: 'Reject',
  escalate: 'Escalate',
  skip: 'Skip',
  edit: 'Save',
};

export type ScreenerStats = Omit<ScreenerStatsRow, 'screenerId'>;

export const EMPTY_SCREENER_STATS: ScreenerStats = {
  accepts: 0,
  rejects: 0,
  escalates: 0,
  skips: 0,
  edits: 0,
  pairedVotes: 0,
  agreements: 0,
  decidedVotes: 0,
  overturnedVotes: 0,
  reasonsIgnored: 0,
  timedReviews: 0,
  quickReviews: 0,
  medianReviewSeconds: null,
  lastActiveAt: '',
};

const ratio = (part: number, whole: number) =>
  whole > 0 ? part / whole : null;

// Rates are null without anything to divide by
export function deriveScreenerMetrics(stats: ScreenerStats) {
  const actions =
    stats.accepts + stats.rejects + stats.escalates + stats.skips + stats.edits;
  return {
    actions,
    acceptRate: ratio(stats.accepts, stats.accepts + stats.rejects),
    agreementRate: ratio(stats.agreements, stats.pairedVotes),
    disagreements: stats.pairedVotes - stats.agreements,
    overturnRate: ratio(stats.overturnedVotes, stats.decidedVotes),
    skipRate: ratio(stats.skips, actions),
    quickRate: ratio(stats.quickReviews, stats.timedReviews),
  };
}

export type ScreenerMetrics = ReturnType<typeof deriveScreenerMetrics>;

export const formatPercent = (value: number | null) =>
  value === null ? '' : `${Math.round(value * 100)}%`;

// Coarsest unit first, two units at most, e.g. "2 h 5 min"
export function formatDuration(seconds: number | null) {
  if (seconds === null) return '';
  const total = Math.round(seconds);
  if (total < 60) return `${total} s`;
  const minutes = Math.floor(total / 60);
  if (minutes < 60) {
    const rest = total % 60;
    return rest > 0 && minutes < 10
      ? `${minutes} min ${rest} s`
      : `${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 48) {
    const rest = minutes % 60;
    return rest > 0 ? `${hours} h ${rest} min` : `${hours} h`;
  }
  return `${Math.floor(hours / 24)} days`;
}
