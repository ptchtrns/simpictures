'use client';

import { useParams, usePathname, useRouter } from 'next/navigation';
import { PictureEntry, usePictureList } from './PictureListProvider';
import { useEffect } from 'react';
import axios from 'axios';
import { pgFullPicture } from '@/app/types/data/pgPicture';
import { useQuery } from '@tanstack/react-query';

async function fetchPicture(
  key: number | string,
): Promise<PictureEntry | null> {
  const params = typeof key === 'number' ? { id: key } : { preview_uuid: key };
  const { data } = await axios.get<pgFullPicture[]>('/api/v1/pictures/fetch', {
    params,
    paramsSerializer: { indexes: null },
  });
  // Prev and next are applied later
  return { data: data[0] ?? null, prev: null, next: null };
}

export function usePictureModal() {
  const router = useRouter();
  const path = usePathname();
  const params = useParams();

  const {
    pictureById,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    originUrl,
  } = usePictureList();

  const currentId = params.id ? Number(params.id) : null;
  const currentPreviewUuid = params.preview_uuid
    ? String(params.preview_uuid)
    : null;
  const currentKey = currentId ?? currentPreviewUuid;

  const isInPictureRoute =
    !!currentKey && path !== originUrl && path.startsWith('/picture/');

  const contextPicture = !!pictureById[currentKey as number | string];

  const { data: standalonePicture = null } = useQuery({
    queryKey: ['picture', currentKey],
    queryFn: () => fetchPicture(currentKey!),
    enabled: !!currentKey && !contextPicture,
    staleTime: Infinity,
  });

  const current =
    pictureById[currentKey as number | string] ?? standalonePicture;

  useEffect(() => {
    if (contextPicture && !current.next && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [current, hasNextPage, isFetchingNextPage, fetchNextPage, contextPicture]);

  const goToOrigin = () => router.push(originUrl);

  return { isInPictureRoute, current, goToOrigin };
}
