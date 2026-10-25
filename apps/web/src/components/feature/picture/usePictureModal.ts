'use client';

import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  pictureNeighboursQueryOptions,
  pictureQueryOptions,
  type PictureAddress,
  type PictureKey,
} from './pictureQueries';
import {
  closePicture,
  usePictureModalKey,
  usePictureModalList,
  useRenderedPathname,
} from './pictureHistory';

export function usePicture(key: PictureKey | null) {
  const queryClient = useQueryClient();
  return useQuery({
    ...pictureQueryOptions(queryClient, key!),
    enabled: key !== null,
  });
}

/**
 * Neighbours of the current picture in the list it was opened from. `next` is
 * 'loading' while they are on their way. `isInList` is false when the picture
 * was not opened from a list.
 */
export function usePictureModal() {
  const queryClient = useQueryClient();
  const key = usePictureModalKey();
  const list = usePictureModalList();
  const renderedPathname = useRenderedPathname();
  const { data: picture } = usePicture(key);
  const id = picture?.id ?? null;
  const isInList = list !== null && id !== null;

  const { data: neighbours } = useQuery({
    ...pictureNeighboursQueryOptions(queryClient, list ?? {}, id ?? 0),
    enabled: isInList,
  });

  // Neighbours of the next steps load ahead, so the arrows are ready on arrival.
  useEffect(() => {
    if (!list || !neighbours) return;
    for (const pic of [neighbours.prev, neighbours.next]) {
      if (pic)
        queryClient.prefetchQuery(
          pictureNeighboursQueryOptions(queryClient, list, pic.id),
        );
    }
  }, [queryClient, list, neighbours]);

  const prev: PictureAddress | null = (isInList && neighbours?.prev) || null;
  let next: PictureAddress | 'loading' | null = null;
  if (isInList) next = neighbours ? neighbours.next : 'loading';

  const goToOrigin = () => closePicture(renderedPathname);

  return { key, prev, next, isInList, goToOrigin };
}
