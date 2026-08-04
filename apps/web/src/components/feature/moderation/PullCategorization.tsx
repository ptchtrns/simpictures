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
  const res = await fetch('/api/v1/moderation/categorization/pull', {
    method: 'POST',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? 'Unexpected error');
  return data;
};

const PullCategorization = ({
  pulledUuid,
  remainingCount,
  claimedCount,
}: {
  pulledUuid: string | null;
  remainingCount: number;
  claimedCount: number;
}) => {
  const router = useRouter();
  const mutation = useMutation({
    mutationFn: pullPicture,
    onSuccess: (data) => {
      if (data.data)
        router.push(`/moderation/categorize/${data.data.previewUuid}`);
    },
  });

  return (
    <BlockElement className="flex flex-col gap-4 p-4">
      <h1 className="text-xl font-bold">Categorize</h1>
      <p className="text-sp-gray-500 dark:text-sp-gray-400">
        Pictures published before categories existed have none. This tool hands
        out one at a time so staff can fill in the missing category and
        subcategory. It goes away once the backlog is empty.
      </p>
      <ul>
        <li>{remainingCount} left to categorize</li>
        <li>{claimedCount} currently assigned to staff</li>
      </ul>
      {pulledUuid ? (
        <>
          <p>You already have a picture to categorize.</p>
          <div>
            <Button
              icon={faArrowRight}
              text="Continue categorizing"
              variant="blue"
              href={`/moderation/categorize/${pulledUuid}`}
            />
          </div>
        </>
      ) : (
        <>
          <p>Pull a picture to categorize.</p>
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
};

export default PullCategorization;
