'use client';

import BlockElement from '@/components/common/BlockElement';
import {
  formatDay,
  formatNumber,
  mutedText,
} from '@/components/feature/catalog/EntryBlocks';
import { displayTimestamp } from '@/lib/utils/displayTimestamp';
import {
  QUICK_REVIEW_LABEL,
  QUICK_REVIEW_SECONDS,
  SCREENER_ACTIONS,
  SCREENER_ACTION_LABELS,
  deriveScreenerMetrics,
  formatDuration,
  formatPercent,
  type ActivityPeriod,
  type ScreenerAction,
} from '@/lib/utils/screenerActivity';
import type { ActivityOverview } from '@/services/moderation/screenerActivity.service';
import { ActivitySection, StatGrid, StatTile, shareOf } from './ActivityBlocks';
import ActivityPeriodSelect from './ActivityPeriodSelect';
import ClaimedPictures from './ClaimedPictures';
import ColumnChart, { type ChartColumn, type ChartSeries } from './ColumnChart';
import HourHeatmap from './HourHeatmap';
import ReasonTable from './ReasonTable';
import ScreenerTable from './ScreenerTable';

// Categorical slots in a fixed order, checked for colour vision deficiencies
const ACTION_COLORS: Record<ScreenerAction, string> = {
  accept: 'bg-[#2a78d6] dark:bg-[#3987e5]',
  reject: 'bg-[#eb6834] dark:bg-[#d95926]',
  escalate: 'bg-[#1baf7a] dark:bg-[#199e70]',
  skip: 'bg-[#eda100] dark:bg-[#c98500]',
  edit: 'bg-[#e87ba4] dark:bg-[#d55181]',
};

const ACTION_SERIES: ChartSeries[] = SCREENER_ACTIONS.map((action) => ({
  key: action,
  label: SCREENER_ACTION_LABELS[action],
  className: ACTION_COLORS[action],
}));

const SCREENER_SERIES: ChartSeries[] = [
  { key: 'screeners', label: 'Screeners', className: ACTION_COLORS.accept },
];

// DD.MM, the year is in the tooltip and the table
const shortDay = (day: string) => formatDay(day).slice(0, 5);

export const MetricDefinitions = () => (
  <BlockElement className="p-4">
    <h2 className="text-lg font-bold mb-2">How these are counted</h2>
    <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[max-content_1fr]">
      <dt className="font-semibold">Accept rate</dt>
      <dd>Accepts out of accept and reject votes.</dd>
      <dt className="font-semibold">Agreement</dt>
      <dd>
        How often a vote matched the other vote of a second opinion. Pictures
        escalated before the second vote are left out.
      </dd>
      <dt className="font-semibold">Disagreements</dt>
      <dd>
        Second opinions where the two votes differed, sending the picture to
        escalation.
      </dd>
      <dt className="font-semibold">Overturned</dt>
      <dd>
        Votes the decision standing on the picture went against, out of the
        votes on decided pictures that did not take that decision themselves.
      </dd>
      <dt className="font-semibold">Reasons ignored</dt>
      <dd>
        Rejections whose reasons were set aside when an escalation was resolved.
      </dd>
      <dt className="font-semibold">Median review</dt>
      <dd>
        Time from pulling a picture to the action on it. Skips and pictures
        pulled before review times were recorded are left out.
      </dd>
      <dt className="font-semibold">{QUICK_REVIEW_LABEL}</dt>
      <dd>
        Reviews faster than {QUICK_REVIEW_SECONDS} seconds, out of the timed
        ones.
      </dd>
    </dl>
  </BlockElement>
);

const ScreenerActivityOverview = ({
  data,
  period,
}: {
  data: ActivityOverview;
  period: ActivityPeriod;
}) => {
  const { queue, team, now } = data;
  const teamMetrics = deriveScreenerMetrics(team);

  const actionColumns: ChartColumn[] = data.actionBuckets.map((bucket) => ({
    key: bucket.start,
    label: shortDay(bucket.start),
    title: data.weeklyBuckets
      ? `Week of ${formatDay(bucket.start)}`
      : formatDay(bucket.start),
    values: bucket.counts,
  }));
  const screenerColumns: ChartColumn[] = data.activeScreenersByWeek.map(
    (week) => ({
      key: week.week,
      label: shortDay(week.week),
      title: `Week of ${formatDay(week.week)}`,
      values: { screeners: week.screeners },
    }),
  );

  return (
    <div className="flex flex-col gap-4">
      <BlockElement className="flex flex-col gap-4 p-4">
        <h1 className="text-xl font-bold">Screener activity</h1>
        <p>
          How the queue is moving and how screening decisions hold up. Days and
          hours are in UTC, the period started on {formatDay(data.since)}.
        </p>
        <ActivityPeriodSelect period={period} />
      </BlockElement>

      <ActivitySection title="Queue" description="Where the queue stands now.">
        <StatGrid>
          <StatTile label="Regular queue" value={formatNumber(queue.regular)} />
          <StatTile label="Escalated" value={formatNumber(queue.escalated)} />
          <StatTile
            label="Custom fields"
            value={formatNumber(queue.customFields)}
          />
          <StatTile
            label="Oldest waiting"
            value={
              queue.oldestQueuedAt &&
              formatDuration((now - Date.parse(queue.oldestQueuedAt)) / 1000)
            }
            hint={
              queue.oldestQueuedAt &&
              `Since ${displayTimestamp(new Date(queue.oldestQueuedAt))}`
            }
          />
          <StatTile
            label="Time to decision, 7 days"
            value={formatDuration(queue.medianDecisionSeconds.week)}
            hint="Median from queued to decided"
          />
          <StatTile
            label="Time to decision, 30 days"
            value={formatDuration(queue.medianDecisionSeconds.month)}
            hint="Median from queued to decided"
          />
          <StatTile
            label="Being screened"
            value={formatNumber(queue.claimed)}
            hint="Pulled, no action yet"
          />
        </StatGrid>
      </ActivitySection>

      <ActivitySection
        title="Being screened now"
        description="Pulled pictures without an action yet, held longest first. A long hold may be a forgotten pull."
      >
        <ClaimedPictures claimed={data.claimed} period={period} now={now} />
      </ActivitySection>

      <ActivitySection
        title="Actions"
        description="Every screening action in the period."
      >
        <StatGrid>
          <StatTile label="Actions" value={formatNumber(teamMetrics.actions)} />
          <StatTile
            label="Active screeners"
            value={formatNumber(data.team.screeners)}
            hint="With at least one action"
          />
          <StatTile
            label="Median review"
            value={formatDuration(team.medianReviewSeconds)}
            hint="From pull to action"
          />
          <StatTile
            label={`Reviews ${QUICK_REVIEW_LABEL.toLowerCase()}`}
            value={shareOf(
              formatPercent(teamMetrics.quickRate),
              team.timedReviews,
            )}
          />
        </StatGrid>
        <ColumnChart
          columns={actionColumns}
          series={ACTION_SERIES}
          columnHeader={data.weeklyBuckets ? 'Week' : 'Day'}
          label={`Actions per ${data.weeklyBuckets ? 'week' : 'day'} by type`}
        />
      </ActivitySection>

      <ActivitySection
        title="Active screeners per week"
        description="Screeners with at least one action in the week, weeks start on Monday."
      >
        <ColumnChart
          columns={screenerColumns}
          series={SCREENER_SERIES}
          columnHeader="Week"
          label="Active screeners per week"
        />
      </ActivitySection>

      <ActivitySection
        title="Busiest hours"
        description="Actions by weekday and hour in UTC, for spotting gaps in coverage."
      >
        <HourHeatmap grid={data.hourGrid} />
      </ActivitySection>

      <ScreenerTable rows={data.screeners} team={team} period={period} />

      {data.reasons.length > 0 ? (
        <ReasonTable
          title="Rejection reasons"
          reasons={data.reasons}
          compareLabel="Previous period"
        />
      ) : (
        <ActivitySection title="Rejection reasons">
          <p>No rejections in this period.</p>
        </ActivitySection>
      )}
      <p className={mutedText}>
        Share is of the {formatNumber(data.rejections)} rejections in the
        period, one may cite several reasons. The previous period is as long and
        ends where this one starts.
      </p>

      <MetricDefinitions />
    </div>
  );
};

export default ScreenerActivityOverview;
