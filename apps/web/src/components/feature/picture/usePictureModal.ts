'use client';

import { useParams, usePathname, useRouter } from 'next/navigation';
import { PictureEntry, usePictureList } from './PictureListProvider';
import { useEffect } from 'react';
import { pgFullPicture } from '@/types/data/pgPicture';
import { useQuery } from '@tanstack/react-query';

async function fetchPicture(
  key: number | string,
): Promise<PictureEntry | null> {
  const searchParams = new URLSearchParams();
  if (typeof key === 'number') searchParams.set('id', String(key));
  else searchParams.set('preview_uuid', key);
  const { data } = (await fetch(`/api/v1/pictures?${searchParams}`).then((r) =>
    r.json(),
  )) as { data: pgFullPicture[] };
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
    disableNavigationInModal,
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

  const goToOrigin = () => {
    if (originUrl) {
      router.push(originUrl);
    } else {
      window.history.back();
    }
  };

  return { isInPictureRoute, current, goToOrigin, disableNavigationInModal };
}
