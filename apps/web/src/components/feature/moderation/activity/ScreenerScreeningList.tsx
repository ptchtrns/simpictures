'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { getRejectionReasonLabel } from '@simpictures/shared';
import InfiniteScrollSentinel from '@/components/common/InfiniteScrollSentinel';
import { mutedText } from '@/components/feature/catalog/EntryBlocks';
import { useInfiniteScroll } from '@/lib/hooks/useInfiniteScroll';
import { displayTimestamp } from '@/lib/utils/displayTimestamp';
import {
  SCREENER_ACTION_LABELS,
  formatDuration,
} from '@/lib/utils/screenerActivity';
import type { ScreenerScreeningRow } from '@/db/queries/screenerActivity';
import type { ScreenerScreeningsPage } from '@/services/moderation/screenerActivity.service';
import ScreeningEntry from './ScreeningEntry';

const fetchScreenings = async (
  screenerId: number,
  cursor?: number,
): Promise<ScreenerScreeningsPage> => {
  const params = new URLSearchParams({ screener: String(screenerId) });
  if (cursor !== undefined) params.set('cursor', String(cursor));
  const res = await fetch(`/api/v1/moderation/activity/screenings?${params}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? 'Unexpected error');
  return data;
};

const reviewTime = (row: ScreenerScreeningRow) =>
  row.claimedAt
    ? formatDuration(
        (Date.parse(row.createdAt) - Date.parse(row.claimedAt)) / 1000,
      )
    : null;

const ScreeningDetails = ({ row }: { row: ScreenerScreeningRow }) => {
  const reasons = (row.reasons ?? []).map(getRejectionReasonLabel);
  const time = reviewTime(row);
  return (
    <>
      {reasons.length > 0 && <span>Reasons: {reasons.join(', ')}</span>}
      {row.customReason && <span>Custom reason: {row.customReason}</span>}
      {row.reasonsIgnored && (
        <span>Reasons ignored when the escalation was resolved</span>
      )}
      {row.note && <span>Note: {row.note}</span>}
      <span className={mutedText}>
        {displayTimestamp(new Date(row.createdAt))}
        {time &&
          `, ${row.action === 'skip' ? 'skipped' : 'decided'} ${time} after pulling`}
      </span>
    </>
  );
};

// Every action of the screener, newest first
const ScreenerScreeningList = ({
  screenerId,
  initialPage,
}: {
  screenerId: number;
  initialPage: ScreenerScreeningsPage;
}) => {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ['screener-screenings', screenerId],
      queryFn: ({ pageParam }) => fetchScreenings(screenerId, pageParam),
      initialPageParam: undefined as number | undefined,
      getNextPageParam: (lastPage) =>
        lastPage.more ? lastPage.cursor : undefined,
      initialData: { pages: [initialPage], pageParams: [undefined] },
      staleTime: 60_000,
    });
  const rows = data.pages.flatMap((page) => page.data);

  const { sentinelRef, isPaused, resume } = useInfiniteScroll(
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  );

  if (rows.length === 0) return <p>No screening actions yet.</p>;

  return (
    <>
      <ul className="flex flex-col gap-2">
        {rows.map((row) => (
          <li key={row.id} className="list-none">
            <ScreeningEntry
              picture={row}
              title={
                <>
                  {SCREENER_ACTION_LABELS[row.action]}
                  {row.final && ', final decision'}
                </>
              }
            >
              <ScreeningDetails row={row} />
            </ScreeningEntry>
          </li>
        ))}
      </ul>
      {hasNextPage && (
        <InfiniteScrollSentinel
          sentinelRef={sentinelRef}
          isFetching={isFetchingNextPage}
          isPaused={isPaused}
          onFetchMore={resume}
          className="h-48"
        />
      )}
    </>
  );
};

export default ScreenerScreeningList;
