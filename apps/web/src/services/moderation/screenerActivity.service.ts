import 'server-only';

import { getRejectionReasonLabel } from '@simpictures/shared';
import { ok, err } from '@/lib/utils/result';
import {
  EMPTY_SCREENER_STATS,
  SCREENER_ACTIONS,
  deriveScreenerMetrics,
  type ActivityPeriod,
  type ScreenerAction,
  type ScreenerStats,
} from '@/lib/utils/screenerActivity';
import {
  selectClaimedPictures,
  selectDailyActions,
  selectHourlyActions,
  selectQueueHealth,
  selectRejectionReasonCounts,
  selectScreenerByUsername,
  selectScreenerEscalations,
  selectScreenerScreenings,
  selectScreenerStats,
  selectScreeners,
  selectTeamStats,
  selectWeeklyActiveScreeners,
  type RejectionReasonCounts,
  type ScreenerScreeningRow,
  type ScreenerStatsRow,
} from '@/db/queries/screenerActivity';

const DAY_MS = 24 * 60 * 60 * 1000;

// Longer periods are charted by week, days would be too thin to read
const WEEKLY_BUCKETS_FROM: ActivityPeriod = 365;

const ESCALATIONS_LIMIT = 20;

const SCREENINGS_PAGE_SIZE = 18;

const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);

// Midnight UTC of the period's first day, so every day in it is whole
function periodStart(period: ActivityPeriod, now = Date.now()) {
  const today = Math.floor(now / DAY_MS) * DAY_MS;
  return today - (period - 1) * DAY_MS;
}

// Monday of the week, in UTC
function weekStart(time: number) {
  const weekday = (new Date(time).getUTCDay() + 6) % 7;
  return Math.floor(time / DAY_MS) * DAY_MS - weekday * DAY_MS;
}

export type ActionBucket = {
  // First day, YYYY-MM-DD
  start: string;
  counts: Record<ScreenerAction, number>;
};

const emptyCounts = () =>
  Object.fromEntries(SCREENER_ACTIONS.map((action) => [action, 0])) as Record<
    ScreenerAction,
    number
  >;

function bucketActions(
  rows: { day: string; action: ScreenerAction; count: number }[],
  since: number,
  weekly: boolean,
): ActionBucket[] {
  const keyOf = (time: number) => isoDay(weekly ? weekStart(time) : time);
  const buckets = new Map<string, ActionBucket>();
  for (let time = since; time <= Date.now(); time += DAY_MS) {
    const start = keyOf(time);
    if (!buckets.has(start))
      buckets.set(start, { start, counts: emptyCounts() });
  }
  for (const row of rows) {
    const bucket = buckets.get(keyOf(Date.parse(row.day)));
    if (bucket) bucket.counts[row.action] += row.count;
  }
  return [...buckets.values()];
}

function fillWeeks(rows: { week: string; screeners: number }[], since: number) {
  const counts = new Map(rows.map((row) => [row.week, row.screeners]));
  const weeks: { week: string; screeners: number }[] = [];
  for (let time = weekStart(since); time <= Date.now(); time += 7 * DAY_MS) {
    const week = isoDay(time);
    weeks.push({ week, screeners: counts.get(week) ?? 0 });
  }
  return weeks;
}

// Seven rows from Monday, 24 hours each
function hourGrid(rows: { weekday: number; hour: number; count: number }[]) {
  const grid = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
  for (const row of rows) grid[row.weekday - 1][row.hour] = row.count;
  return grid;
}

export type ReasonShare = {
  id: string;
  label: string;
  count: number;
  // Of the rejections, null without any
  share: number | null;
  compareCount: number;
  compareShare: number | null;
};

// Reasons of either set, most cited first
function compareReasons(
  current: RejectionReasonCounts,
  compare: RejectionReasonCounts,
): ReasonShare[] {
  const ids = new Set([
    ...current.reasons.map((r) => r.reason),
    ...compare.reasons.map((r) => r.reason),
  ]);
  const countOf = (counts: RejectionReasonCounts, id: string) =>
    counts.reasons.find((r) => r.reason === id)?.count ?? 0;
  const shareOf = (count: number, rejections: number) =>
    rejections > 0 ? count / rejections : null;

  return [...ids]
    .map((id) => {
      const count = countOf(current, id);
      const compareCount = countOf(compare, id);
      return {
        id,
        label: getRejectionReasonLabel(id),
        count,
        share: shareOf(count, current.rejections),
        compareCount,
        compareShare: shareOf(compareCount, compare.rejections),
      };
    })
    .sort((a, b) => b.count - a.count || b.compareCount - a.compareCount);
}

const statsOf = (row: ScreenerStatsRow | undefined): ScreenerStats => {
  if (!row) return EMPTY_SCREENER_STATS;
  const { screenerId: _screenerId, ...stats } = row;
  return stats;
};

export type ScreenerActivityRow = {
  // Null for actions of deleted accounts
  screenerId: number | null;
  username: string | null;
  roles: string[];
  stats: ScreenerStats;
  // Latest action ever, the period's stats may have none
  lastActiveAt: string | null;
};

export async function getActivityOverview(period: ActivityPeriod) {
  const since = periodStart(period);
  const sinceDate = new Date(since);
  const previousSince = new Date(since - period * DAY_MS);

  const [
    queue,
    claimed,
    daily,
    weekly,
    hourly,
    stats,
    team,
    reasons,
    previousReasons,
  ] = await Promise.all([
    selectQueueHealth(),
    selectClaimedPictures(),
    selectDailyActions(sinceDate),
    selectWeeklyActiveScreeners(sinceDate),
    selectHourlyActions(sinceDate),
    selectScreenerStats(sinceDate),
    selectTeamStats(sinceDate),
    selectRejectionReasonCounts({ since: sinceDate }),
    selectRejectionReasonCounts({ since: previousSince, until: sinceDate }),
  ]);

  const activeIds = stats.flatMap((row) =>
    row.screenerId !== null ? [row.screenerId] : [],
  );
  const screeners = await selectScreeners(activeIds);

  const rows: ScreenerActivityRow[] = screeners.map((screener) => ({
    screenerId: screener.id,
    username: screener.username,
    roles: screener.roles ?? [],
    stats: statsOf(stats.find((row) => row.screenerId === screener.id)),
    lastActiveAt: screener.lastActiveAt,
  }));
  const deleted = stats.find((row) => row.screenerId === null);
  if (deleted)
    rows.push({
      screenerId: null,
      username: null,
      roles: [],
      stats: statsOf(deleted),
      lastActiveAt: deleted.lastActiveAt,
    });
  rows.sort(
    (a, b) =>
      deriveScreenerMetrics(b.stats).actions -
        deriveScreenerMetrics(a.stats).actions ||
      (b.lastActiveAt ?? '').localeCompare(a.lastActiveAt ?? ''),
  );

  return ok({
    // When the numbers were read, for how long ago things happened
    now: Date.now(),
    since: isoDay(since),
    queue,
    claimed,
    weeklyBuckets: period >= WEEKLY_BUCKETS_FROM,
    actionBuckets: bucketActions(daily, since, period >= WEEKLY_BUCKETS_FROM),
    activeScreenersByWeek: fillWeeks(weekly, since),
    hourGrid: hourGrid(hourly),
    team: team ?? { ...EMPTY_SCREENER_STATS, screeners: 0 },
    screeners: rows,
    reasons: compareReasons(reasons, previousReasons),
    rejections: reasons.rejections,
  });
}

export type ActivityOverview = NonNullable<
  Awaited<ReturnType<typeof getActivityOverview>>[1]
>;

export async function getScreenerActivity(
  username: string,
  period: ActivityPeriod,
) {
  const screener = await selectScreenerByUsername(username);
  if (!screener) return err({ reason: 'ScreenerNotFound' as const });

  const since = periodStart(period);
  const sinceDate = new Date(since);
  const [
    [stats],
    team,
    screeners,
    reasons,
    teamReasons,
    escalations,
    screenings,
  ] = await Promise.all([
    selectScreenerStats(sinceDate, screener.id),
    selectTeamStats(sinceDate),
    selectScreeners([screener.id]),
    selectRejectionReasonCounts({ since: sinceDate, screenerId: screener.id }),
    selectRejectionReasonCounts({ since: sinceDate }),
    selectScreenerEscalations(screener.id, ESCALATIONS_LIMIT),
    getScreenerScreeningsPage(screener.id),
  ]);

  // Every screener is listed, with this one among them
  const profile = screeners.find((row) => row.id === screener.id);

  return ok({
    since: isoDay(since),
    screener: {
      id: screener.id,
      username: screener.username,
      roles: profile?.roles ?? [],
      lastActiveAt: profile?.lastActiveAt ?? null,
    },
    stats: statsOf(stats),
    team: team ?? { ...EMPTY_SCREENER_STATS, screeners: 0 },
    reasons: compareReasons(reasons, teamReasons),
    rejections: reasons.rejections,
    escalations,
    screenings,
  });
}

export type ScreenerActivity = NonNullable<
  Awaited<ReturnType<typeof getScreenerActivity>>[1]
>;

export type ScreenerScreeningsPage = {
  data: ScreenerScreeningRow[];
  cursor?: number;
  more: boolean;
};

export async function getScreenerScreeningsPage(
  screenerId: number,
  cursor?: number,
): Promise<ScreenerScreeningsPage> {
  const rows = await selectScreenerScreenings(screenerId, {
    limit: SCREENINGS_PAGE_SIZE + 1,
    cursor,
  });
  const more = rows.length > SCREENINGS_PAGE_SIZE;
  if (more) rows.pop();
  return { data: rows, cursor: rows.at(-1)?.id, more };
}
