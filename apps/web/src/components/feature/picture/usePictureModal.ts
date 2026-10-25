'use client';

import { useEffect } from 'react';
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { usePictureList } from './PictureListProvider';
import {
  pictureKey,
  pictureQueryOptions,
  picturesQueryOptions,
  type PictureEntryData,
  type PictureKey,
} from './pictureQueries';
import {
  closePicture,
  usePictureModalKey,
  useRenderedPathname,
} from './pictureHistory';

// Next page is requested this many pictures before the end of the list.
const PREFETCH_DISTANCE = 3;

export function usePicture(key: PictureKey | null) {
  const queryClient = useQueryClient();
  return useQuery({
    ...pictureQueryOptions(queryClient, key!),
    enabled: key !== null,
  });
}

/**
 * Neighbours of the current picture in the list it was opened from. `next` is
 * 'loading' while the page after the last loaded picture is on its way.
 * `isInList` is false when the picture was not opened from a loaded list.
 */
export function usePictureModal() {
  const key = usePictureModalKey();
  const renderedPathname = useRenderedPathname();
  const { activeList, originUrl } = usePictureList();
  const isListActive = !!activeList && activeList.originUrl === originUrl;

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      ...picturesQueryOptions(activeList?.filter ?? {}),
      enabled: isListActive,
    });

  const pictures = isListActive
    ? (data?.pages.flatMap((page) => page.data) ?? [])
    : [];
  const index = pictures.findIndex((pic) => pictureKey(pic) === key);
  const isNearEnd =
    index !== -1 && index >= pictures.length - 1 - PREFETCH_DISTANCE;

  useEffect(() => {
    if (isNearEnd && hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [isNearEnd, hasNextPage, isFetchingNextPage, fetchNextPage]);

  let prev: PictureEntryData | null = null;
  let next: PictureEntryData | 'loading' | null = null;
  if (index !== -1) {
    if (index > 0) prev = pictures[index - 1];
    if (index < pictures.length - 1) next = pictures[index + 1];
    else if (hasNextPage) next = 'loading';
  }

  const goToOrigin = () => closePicture(renderedPathname);

  return { key, prev, next, isInList: index !== -1, goToOrigin };
}
