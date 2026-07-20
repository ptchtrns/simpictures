'use client';

import { useMutation } from '@tanstack/react-query';
import { faWandMagicSparkles } from '@fortawesome/free-solid-svg-icons';
import { Button } from '@/components/common/Button';
import BlockElement from '@/components/common/BlockElement';
import { ApiResponse } from '@/types/response';

const pullPicture = async (): Promise<ApiResponse> => {
  const res = await fetch('/api/v1/moderation/screen', { method: 'POST' });
  return res.json();
};

export default function Pull() {
  const mutation = useMutation({ mutationFn: pullPicture });

  return (
    <BlockElement className="flex flex-col gap-4 p-4">
      <h1 className="text-xl font-bold">Screen</h1>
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
    </BlockElement>
  );
}
