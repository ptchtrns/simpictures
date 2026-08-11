'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useContext } from 'react';
import {
  faWandMagicSparkles,
  faArrowRight,
  faTriangleExclamation,
  faPen,
} from '@fortawesome/free-solid-svg-icons';
import { Button } from '@/components/common/Button';
import BlockElement from '@/components/common/BlockElement';
import FormMessage from '@/components/common/FormMessage';
import { ApiResponse } from '@/types/response';
import { AuthContext } from '@/components/layout/AuthWrapper';
import { sessionUserIsAdmin } from '@/lib/utils/authPredicates';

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
}) => {
  const router = useRouter();
  const { user } = useContext(AuthContext);
  const isAdmin = sessionUserIsAdmin(user);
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
    { value: escalatedCount, label: 'Escalated' },
    { value: customFieldQueueCount, label: 'Custom fields queue' },
    { value: awaitingSecondOpinionCount, label: 'Awaiting second opinion' },
  ];
  const screenedStats = [
    { value: acceptedCount + rejectedCount, label: 'Screened total' },
    { value: acceptedCount, label: 'Accepted' },
    { value: rejectedCount, label: 'Rejected' },
  ];

  return (
    <BlockElement className="flex flex-col gap-4 p-4">
      <h1 className="text-xl font-bold">Screen</h1>
      <BlockElement
        bordered={false}
        className="flex items-center justify-between gap-4 p-4 bg-sp-blue-400/15"
      >
        <span className="font-medium">Available for you to screen</span>
        <span className="text-3xl font-bold text-sp-blue-500">
          {availableForScreenerCount}
        </span>
      </BlockElement>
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
          <div>
            <Button
              icon={faArrowRight}
              text="Continue screening"
              variant="blue"
              href={`/moderation/screen/${pulledUuid}`}
            />
          </div>
        </>
      ) : (
        <>
          <p>Pull a picture to screen.</p>
          <div className="flex gap-4">
            <Button
              icon={faWandMagicSparkles}
              text="Pull picture"
              variant="blue"
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending}
            />
            {isAdmin && (
              <Button
                icon={faTriangleExclamation}
                text="Pull escalated picture"
                variant="blue"
                onClick={() => escalatedMutation.mutate()}
                disabled={escalatedMutation.isPending}
              />
            )}
            {isAdmin && (
              <Button
                icon={faPen}
                text="Pull custom-field picture"
                variant="blue"
                onClick={() => customFieldMutation.mutate()}
                disabled={customFieldMutation.isPending}
              />
            )}
          </div>
        </>
      )}
      {mutation.isError && <FormMessage>{mutation.error.message}</FormMessage>}
      {escalatedMutation.isError && (
        <FormMessage>{escalatedMutation.error.message}</FormMessage>
      )}
      {customFieldMutation.isError && (
        <FormMessage>{customFieldMutation.error.message}</FormMessage>
      )}
    </BlockElement>
  );
};

export default Pull;
