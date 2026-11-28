'use client';

import type { ReactNode } from 'react';
import { DataTable } from '@/components/feature/data/DataTable';
import { formatNumber } from '@/components/feature/catalog/EntryBlocks';
import {
  QUICK_REVIEW_LABEL,
  deriveScreenerMetrics,
  formatDuration,
  formatPercent,
  type ScreenerMetrics,
  type ScreenerStats,
} from '@/lib/utils/screenerActivity';
import { shareOf } from './ActivityBlocks';

type Side = { stats: ScreenerStats; metrics: ScreenerMetrics };

type Metric = {
  label: string;
  // Counts of the team are averaged per active screener, see perScreener
  value: (side: Side, perScreener: (count: number) => number) => ReactNode;
};

const count = (value: number) => formatNumber(Math.round(value * 10) / 10);

const METRICS: Metric[] = [
  { label: 'Actions', value: (s, per) => count(per(s.metrics.actions)) },
  { label: 'Accepts', value: (s, per) => count(per(s.stats.accepts)) },
  { label: 'Rejects', value: (s, per) => count(per(s.stats.rejects)) },
  { label: 'Escalations', value: (s, per) => count(per(s.stats.escalates)) },
  { label: 'Skips', value: (s, per) => count(per(s.stats.skips)) },
  { label: 'Saves', value: (s, per) => count(per(s.stats.edits)) },
  { label: 'Accept rate', value: (s) => formatPercent(s.metrics.acceptRate) },
  {
    label: 'Agreement',
    value: (s) =>
      shareOf(formatPercent(s.metrics.agreementRate), s.stats.pairedVotes),
  },
  {
    label: 'Disagreements',
    value: (s, per) => count(per(s.metrics.disagreements)),
  },
  {
    label: 'Overturned',
    value: (s) =>
      shareOf(formatPercent(s.metrics.overturnRate), s.stats.decidedVotes),
  },
  {
    label: 'Reasons ignored',
    value: (s, per) => count(per(s.stats.reasonsIgnored)),
  },
  { label: 'Skip rate', value: (s) => formatPercent(s.metrics.skipRate) },
  {
    label: 'Median review',
    value: (s) => formatDuration(s.stats.medianReviewSeconds),
  },
  {
    label: QUICK_REVIEW_LABEL,
    value: (s) =>
      shareOf(formatPercent(s.metrics.quickRate), s.stats.timedReviews),
  },
];

/* A screener's numbers next to the team's, counts per active screener. */
const ScreenerComparison = ({
  username,
  stats,
  team,
}: {
  username: string;
  stats: ScreenerStats;
  team: ScreenerStats & { screeners: number };
}) => {
  const screener = { stats, metrics: deriveScreenerMetrics(stats) };
  const whole = { stats: team, metrics: deriveScreenerMetrics(team) };
  const perScreener = (value: number) =>
    team.screeners > 0 ? value / team.screeners : 0;

  return (
    <DataTable
      title="Compared with the team"
      rows={METRICS}
      rowKey={(metric) => metric.label}
      columns={[
        { label: 'Metric', cell: (metric) => metric.label },
        {
          label: username,
          numeric: true,
          cell: (metric) => metric.value(screener, (value) => value),
        },
        {
          label: 'Team average',
          numeric: true,
          cell: (metric) => metric.value(whole, perScreener),
        },
      ]}
    />
  );
};

export default ScreenerComparison;
