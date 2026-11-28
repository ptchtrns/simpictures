'use client';

import { DataTable } from '@/components/feature/data/DataTable';
import { formatNumber } from '@/components/feature/catalog/EntryBlocks';
import { formatPercent } from '@/lib/utils/screenerActivity';
import type { ReasonShare } from '@/services/moderation/screenerActivity.service';

/*
 * Rejection reasons with the share of rejections citing each, next to the
 * share in what they are compared with, e.g. the previous period.
 */
const ReasonTable = ({
  title,
  reasons,
  compareLabel,
}: {
  title: string;
  reasons: ReasonShare[];
  compareLabel: string;
}) => (
  <DataTable
    title={title}
    noun="reason"
    rows={reasons}
    rowKey={(row) => row.id}
    columns={[
      { label: 'Reason', cell: (row) => row.label },
      {
        label: 'Rejections',
        numeric: true,
        cell: (row) => formatNumber(row.count),
      },
      {
        label: 'Share',
        numeric: true,
        cell: (row) => formatPercent(row.share),
      },
      {
        label: compareLabel,
        numeric: true,
        cell: (row) => formatPercent(row.compareShare),
      },
    ]}
  />
);

export default ReasonTable;
