'use client';

import {
  DataTable,
  type DataColumn,
} from '@/components/feature/data/DataTable';
import {
  EntryLink,
  formatNumber,
  mutedText,
} from '@/components/feature/catalog/EntryBlocks';
import { displayTimestamp } from '@/lib/utils/displayTimestamp';
import {
  QUICK_REVIEW_LABEL,
  deriveScreenerMetrics,
  formatDuration,
  formatPercent,
  screenerActivityHref,
  type ActivityPeriod,
  type ScreenerStats,
} from '@/lib/utils/screenerActivity';
import type { ScreenerActivityRow } from '@/services/moderation/screenerActivity.service';
import { shareOf } from './ActivityBlocks';

type Row = ScreenerActivityRow & { team?: boolean };

const ScreenerName = ({
  row,
  period,
}: {
  row: Row;
  period: ActivityPeriod;
}) => {
  if (row.team) return 'Whole team';
  if (!row.username) return <span className={mutedText}>Deleted accounts</span>;
  return (
    <EntryLink href={screenerActivityHref(row.username, period)}>
      {row.username}
    </EntryLink>
  );
};

const columns = (period: ActivityPeriod): DataColumn<Row>[] => {
  const metrics = (row: Row) => deriveScreenerMetrics(row.stats);
  // Nothing to show for a screener without actions in the period
  const active = (row: Row) => metrics(row).actions > 0;
  return [
    {
      label: 'Screener',
      cell: (row) => <ScreenerName row={row} period={period} />,
    },
    {
      label: 'Actions',
      numeric: true,
      cell: (row) => formatNumber(metrics(row).actions),
    },
    {
      label: 'Accept rate',
      numeric: true,
      cell: (row) => formatPercent(metrics(row).acceptRate),
    },
    {
      label: 'Agreement',
      numeric: true,
      cell: (row) =>
        shareOf(
          formatPercent(metrics(row).agreementRate),
          row.stats.pairedVotes,
        ),
    },
    {
      label: 'Disagreements',
      numeric: true,
      cell: (row) =>
        active(row) ? formatNumber(metrics(row).disagreements) : null,
    },
    {
      label: 'Overturned',
      numeric: true,
      cell: (row) =>
        shareOf(
          formatPercent(metrics(row).overturnRate),
          row.stats.decidedVotes,
        ),
    },
    {
      label: 'Reasons ignored',
      numeric: true,
      cell: (row) =>
        active(row) ? formatNumber(row.stats.reasonsIgnored) : null,
    },
    {
      label: 'Skip rate',
      numeric: true,
      cell: (row) => formatPercent(metrics(row).skipRate),
    },
    {
      label: 'Median review',
      numeric: true,
      cell: (row) => formatDuration(row.stats.medianReviewSeconds),
    },
    {
      label: QUICK_REVIEW_LABEL,
      numeric: true,
      cell: (row) =>
        shareOf(formatPercent(metrics(row).quickRate), row.stats.timedReviews),
    },
    {
      label: 'Last active',
      cell: (row) =>
        row.team ? null : row.lastActiveAt ? (
          displayTimestamp(new Date(row.lastActiveAt))
        ) : (
          <span className={mutedText}>Never</span>
        ),
    },
  ];
};

const ScreenerTable = ({
  rows,
  team,
  period,
}: {
  rows: ScreenerActivityRow[];
  team: ScreenerStats;
  period: ActivityPeriod;
}) => (
  <DataTable<Row>
    title="Screeners"
    rows={[
      ...rows,
      {
        screenerId: null,
        username: null,
        roles: [],
        stats: team,
        lastActiveAt: null,
        team: true,
      },
    ]}
    rowKey={(row) =>
      row.team ? 'team' : row.screenerId === null ? 'deleted' : row.screenerId
    }
    columns={columns(period)}
  />
);

export default ScreenerTable;
