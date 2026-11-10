'use client';

import { use } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import InfiniteScrollSentinel from '@/components/common/InfiniteScrollSentinel';
import { useInfiniteScroll } from '@/lib/hooks/useInfiniteScroll';
import { displayTimestamp } from '@/lib/utils/displayTimestamp';
import type { ScreenerVoteRow } from '@/db/queries/pictures';
import type { ScreenerVotesPage } from '@/services/submissions/pullSubmission.service';
import { pictureHref } from '../picture/pictureQueries';
import ScreeningPictureRow from './ScreeningPictureRow';

const voteLabels: Record<ScreenerVoteRow['action'], string> = {
  accept: 'Accept',
  reject: 'Reject',
  escalate: 'Escalate',
  edit: 'Save',
  skip: 'Skip',
};

// Where the picture stands now, the vote itself is formed already
const voteStatus = (vote: ScreenerVoteRow) => {
  if (vote.status === 'accepted') return 'Accepted';
  if (vote.status === 'rejected') return 'Rejected';
  if (vote.status !== 'queued') return 'No longer in the queue';
  const stage = vote.isEscalated ? 'Escalated' : 'Awaiting second opinion';
  return vote.queuePosition != null
    ? `${stage}, number ${vote.queuePosition} in the queue`
    : stage;
};

const fetchVotes = async (cursor?: number): Promise<ScreenerVotesPage> => {
  const params = new URLSearchParams();
  if (cursor !== undefined) params.set('cursor', String(cursor));
  const res = await fetch(`/api/v1/moderation/submission/votes?${params}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? 'Unexpected error');
  return data;
};

const ScreenerVoteList = ({
  initialData,
}: {
  /** Server-fetched first page, streamed in as a promise. */
  initialData: Promise<ScreenerVotesPage>;
}) => {
  const initialPage = use(initialData);

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ['screener-votes'],
      queryFn: ({ pageParam }) => fetchVotes(pageParam),
      initialPageParam: undefined as number | undefined,
      getNextPageParam: (lastPage) =>
        lastPage.more ? lastPage.cursor : undefined,
      initialData: { pages: [initialPage], pageParams: [undefined] },
      staleTime: 60_000,
    });
  const votes = data.pages.flatMap((page) => page.data);

  const { sentinelRef, isPaused, resume } = useInfiniteScroll(
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  );

  if (votes.length === 0) {
    return <p>You have not voted on any picture yet.</p>;
  }

  return (
    <>
      <ul className="flex flex-col gap-2 list-none">
        {votes.map((vote) => (
          <li key={vote.id} className="list-none">
            <ScreeningPictureRow
              href={pictureHref({
                id: vote.pictureId,
                status: vote.status,
                previewUuid: vote.previewUuid,
              })}
              pictureId={vote.pictureId}
              image={vote.image}
              storageVersion={vote.storageVersion}
              previewHash={vote.previewHash}
              title={
                <>
                  {voteLabels[vote.action]}
                  {vote.final && ', final decision'}
                </>
              }
            >
              <span>{voteStatus(vote)}</span>
              <span className="text-sp-gray-500 dark:text-sp-gray-400">
                {displayTimestamp(new Date(vote.createdAt))}
              </span>
            </ScreeningPictureRow>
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

export default ScreenerVoteList;
