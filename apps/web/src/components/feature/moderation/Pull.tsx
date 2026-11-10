'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { Suspense, useContext } from 'react';
import {
  faWandMagicSparkles,
  faArrowRight,
  faTriangleExclamation,
  faPen,
} from '@fortawesome/free-solid-svg-icons';
import { Button } from '@/components/common/Button';
import BlockElement from '@/components/common/BlockElement';
import FormMessage from '@/components/common/FormMessage';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import { ApiResponse } from '@/types/response';
import { AuthContext } from '@/components/layout/AuthWrapper';
import {
  sessionUserIsDatabaseManager,
  sessionUserIsScreener,
  sessionUserIsSeniorScreener,
} from '@/lib/utils/authPredicates';
import { displayTimestamp } from '@/lib/utils/displayTimestamp';
import type { ScreenerVoteRow } from '@/db/queries/pictures';
import {
  pictureHref,
  type PictureListResponse,
} from '../picture/pictureQueries';
import PictureList from '../picture/PictureList';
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

const pullPicture = async (): Promise<ApiResponse<{ previewUuid: string }>> => {
  const res = await fetch('/api/v1/moderation/submission/pull', {
    method: 'POST',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? 'Unexpected error');
  return data;
};

const pullEscalatedPicture = async (): Promise<
  ApiResponse<{ previewUuid: string }>
> => {
  const res = await fetch('/api/v1/moderation/submission/pull-escalated', {
    method: 'POST',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? 'Unexpected error');
  return data;
};

const pullCustomFieldPicture = async (): Promise<
  ApiResponse<{ previewUuid: string }>
> => {
  const res = await fetch('/api/v1/moderation/submission/pull-custom-fields', {
    method: 'POST',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? 'Unexpected error');
  return data;
};

const Pull = ({
  pulledUuid,
  queuedCount,
  processingCount,
  acceptedCount,
  rejectedCount,
  escalatedCount,
  awaitingSecondOpinionCount,
  availableForScreenerCount,
  customFieldQueueCount,
  votes,
  queueInitialData,
}: {
  pulledUuid: string | null;
  queuedCount: number;
  processingCount: number;
  acceptedCount: number;
  rejectedCount: number;
  escalatedCount: number;
  awaitingSecondOpinionCount: number;
  availableForScreenerCount: number;
  customFieldQueueCount: number;
  votes: ScreenerVoteRow[];
  /** First page of the queue, server-fetched for senior screeners. */
  queueInitialData?: Promise<PictureListResponse>;
}) => {
  const router = useRouter();
  const { user } = useContext(AuthContext);
  const isScreener = sessionUserIsScreener(user);
  const isSeniorScreener = sessionUserIsSeniorScreener(user);
  const isDatabaseManager = sessionUserIsDatabaseManager(user);
  const mutation = useMutation({
    mutationFn: pullPicture,
    onSuccess: (data) => {
      if (data.data) router.push(`/moderation/screen/${data.data.previewUuid}`);
    },
  });
  const escalatedMutation = useMutation({
    mutationFn: pullEscalatedPicture,
    onSuccess: (data) => {
      if (data.data) router.push(`/moderation/screen/${data.data.previewUuid}`);
    },
  });
  const customFieldMutation = useMutation({
    mutationFn: pullCustomFieldPicture,
    onSuccess: (data) => {
      if (data.data) router.push(`/moderation/screen/${data.data.previewUuid}`);
    },
  });

  const queueStats = [
    { value: processingCount, label: 'Processing' },
    { value: queuedCount, label: 'In queue' },
    { value: customFieldQueueCount, label: 'Custom fields queue' },
    { value: awaitingSecondOpinionCount, label: 'Awaiting second opinion' },
    { value: escalatedCount, label: 'Escalated' },
  ];
  const screenedStats = [
    { value: acceptedCount + rejectedCount, label: 'Screened total' },
    { value: acceptedCount, label: 'Accepted' },
    { value: rejectedCount, label: 'Rejected' },
  ];

  return (
    <div className="flex flex-col gap-4">
      <BlockElement className="flex flex-col gap-4 p-4">
        <h1 className="text-xl font-bold">Screen</h1>
        <div>
          <h2 className="text-sm font-normal text-sp-gray-500 dark:text-sp-gray-400 mb-2">
            Queue
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {queueStats.map(({ value, label }) => (
              <BlockElement
                key={label}
                bgVariant="alternative"
                className="flex flex-col items-center gap-1 p-4"
              >
                <span className="text-3xl font-bold">{value}</span>
                <span className="text-sm text-sp-gray-500 dark:text-sp-gray-400 text-center">
                  {label}
                </span>
              </BlockElement>
            ))}
          </div>
        </div>
        <div>
          <h2 className="text-sm font-normal text-sp-gray-500 dark:text-sp-gray-400 mb-2">
            Screened
          </h2>
          <div className="grid grid-cols-3 gap-4">
            {screenedStats.map(({ value, label }) => (
              <BlockElement
                key={label}
                bgVariant="alternative"
                className="flex flex-col items-center gap-1 p-4"
              >
                <span className="text-3xl font-bold">{value}</span>
                <span className="text-sm text-sp-gray-500 dark:text-sp-gray-400 text-center">
                  {label}
                </span>
              </BlockElement>
            ))}
          </div>
        </div>
        {pulledUuid ? (
          <>
            <p>You already have a submission being screened.</p>
            <div className="flex items-center gap-4">
              <Button
                icon={faArrowRight}
                text="Continue screening"
                variant="blue"
                href={`/moderation/screen/${pulledUuid}`}
              />
              <span className="text-sp-gray-500 dark:text-sp-gray-400">
                {availableForScreenerCount} available to screen
              </span>
            </div>
          </>
        ) : (
          isScreener && (
            <>
              <p>Pull a picture to screen.</p>
              <div className="flex items-center gap-4">
                <Button
                  icon={faWandMagicSparkles}
                  text="Pull picture"
                  variant="blue"
                  onClick={() => mutation.mutate()}
                  disabled={mutation.isPending}
                />
                <span className="text-sp-gray-500 dark:text-sp-gray-400">
                  {availableForScreenerCount} available to screen
                </span>
              </div>
            </>
          )
        )}
        {mutation.isError && (
          <FormMessage>{mutation.error.message}</FormMessage>
        )}
      </BlockElement>
      {isDatabaseManager && !pulledUuid && (
        <BlockElement className="flex flex-col gap-4 p-4">
          <h1 className="text-xl font-bold">Custom fields</h1>
          <p>Pull a picture from the custom-field queue.</p>
          <div>
            <Button
              icon={faPen}
              text="Pull custom-field picture"
              variant="blue"
              onClick={() => customFieldMutation.mutate()}
              disabled={customFieldMutation.isPending}
            />
          </div>
          {customFieldMutation.isError && (
            <FormMessage>{customFieldMutation.error.message}</FormMessage>
          )}
        </BlockElement>
      )}
      {isSeniorScreener && !pulledUuid && (
        <BlockElement className="flex flex-col gap-4 p-4">
          <h1 className="text-xl font-bold">Escalated</h1>
          <p>Pull a picture that was escalated for a second opinion.</p>
          <div>
            <Button
              icon={faTriangleExclamation}
              text="Pull escalated picture"
              variant="blue"
              onClick={() => escalatedMutation.mutate()}
              disabled={escalatedMutation.isPending}
            />
          </div>
          {escalatedMutation.isError && (
            <FormMessage>{escalatedMutation.error.message}</FormMessage>
          )}
        </BlockElement>
      )}
      <BlockElement className="flex flex-col gap-4 p-4">
        <h1 className="text-xl font-bold">Your latest votes</h1>
        {votes.length === 0 ? (
          <p>You have not voted on any picture yet.</p>
        ) : (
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
        )}
      </BlockElement>
      {isSeniorScreener && (
        <BlockElement className="flex flex-col gap-4 p-4">
          <h1 className="text-xl font-bold">Queued pictures</h1>
          <div className="max-h-[32rem] overflow-y-auto">
            <Suspense fallback={<LoadingAnimationCircle className="my-8" />}>
              <PictureList
                filter={{ status: 'queued' }}
                overrideListStyle="queue"
                emptyMessage="The queue is empty."
                initialData={queueInitialData}
              />
            </Suspense>
          </div>
        </BlockElement>
      )}
    </div>
  );
};

export default Pull;
