'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useContext } from 'react';
import {
  faWandMagicSparkles,
  faArrowRight,
  faTriangleExclamation,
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

const Pull = ({
  pulledUuid,
  queuedCount,
  processingCount,
  acceptedCount,
  rejectedCount,
  escalatedCount,
}: {
  pulledUuid: string | null;
  queuedCount: number;
  processingCount: number;
  acceptedCount: number;
  rejectedCount: number;
  escalatedCount: number;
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

  return (
    <BlockElement className="flex flex-col gap-4 p-4">
      <h1 className="text-xl font-bold">Screen</h1>
      <ul>
        <li>{processingCount} processing</li>
        <li>{queuedCount} in queue</li>
        <li>{escalatedCount} escalated</li>
        <li>{acceptedCount + rejectedCount} screened total</li>
        <li>{acceptedCount} accepted</li>
        <li>{rejectedCount} rejected</li>
      </ul>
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
          </div>
        </>
      )}
      {mutation.isError && <FormMessage>{mutation.error.message}</FormMessage>}
      {escalatedMutation.isError && (
        <FormMessage>{escalatedMutation.error.message}</FormMessage>
      )}
    </BlockElement>
  );
};

export default Pull;
