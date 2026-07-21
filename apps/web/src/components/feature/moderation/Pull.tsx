'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import {
  faWandMagicSparkles,
  faArrowRight,
} from '@fortawesome/free-solid-svg-icons';
import { Button } from '@/components/common/Button';
import BlockElement from '@/components/common/BlockElement';
import FormMessage from '@/components/common/FormMessage';
import { ApiResponse } from '@/types/response';

const pullPicture = async (): Promise<ApiResponse<{ previewUuid: string }>> => {
  const res = await fetch('/api/v1/moderation/submission/pull', {
    method: 'POST',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? 'Unexpected error');
  return data;
};

export default function Pull({
  pulledUuid,
  queuedCount,
  processingCount,
}: {
  pulledUuid: string | null;
  queuedCount: number;
  processingCount: number;
}) {
  const router = useRouter();
  const mutation = useMutation({
    mutationFn: pullPicture,
    onSuccess: (data) => {
      if (data.data) router.push(`/moderation/screen/${data.data.previewUuid}`);
    },
  });

  return (
    <BlockElement className="flex flex-col gap-4 p-4">
      <h1 className="text-xl font-bold">Screen</h1>
      <p className="text-sp-gray-300">
        {queuedCount} in queue, {processingCount} processing
      </p>
      {pulledUuid ? (
        <>
          <p className="text-sp-gray-300">
            You already have a submission being screened.
          </p>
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
          <p className="text-sp-gray-300">Pull a picture to screen.</p>
          <div>
            <Button
              icon={faWandMagicSparkles}
              text="Pull picture"
              variant="blue"
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending}
            />
          </div>
        </>
      )}
      {mutation.isError && <FormMessage>{mutation.error.message}</FormMessage>}
    </BlockElement>
  );
}
