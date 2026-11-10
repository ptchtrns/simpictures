'use client';

import { useListStyle } from './ListStyleProvider';
import { ModalListContext } from './PictureLink';
import {
  pictureKey,
  picturesQueryOptions,
  type PictureListResponse,
} from './pictureQueries';
import type { ListStyle } from '@/lib/utils/listStyle';

import PictureIcon from './PictureIcon';
import { useInfiniteScroll } from '@/lib/hooks/useInfiniteScroll';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import PictureCard from './PictureCard';
import PictureListSkeleton from './PictureListSkeleton';
import { use, useRef } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { PicturesFilter } from '@/db/queries/pictures';
import { Button } from '@/components/common/Button';
import { faPlay } from '@fortawesome/free-solid-svg-icons';
import HighlightSubmission from '../moderation/HighlightSubmission';
import QueuedPictureRow from '../moderation/QueuedPictureRow';

const PictureList = ({
  filter,
  overrideListStyle,
  disableNavigationInModal = false,
  initialData,
  emptyMessage,
}: {
  filter: PicturesFilter;
  overrideListStyle?: ListStyle;
  disableNavigationInModal?: boolean;
  /** Server-fetched first page for this filter, streamed in as a promise. */
  initialData?: Promise<PictureListResponse>;
  /** Shown instead of an empty list. */
  emptyMessage?: string;
}) => {
  const [preferredListStyle] = useListStyle();
  const initialPage = initialData ? use(initialData) : undefined;

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isPending } =
    useInfiniteQuery({
      ...picturesQueryOptions(filter),
      initialData: initialPage && {
        pages: [initialPage],
        pageParams: [undefined],
      },
    });
  const pictures = data?.pages.flatMap((page) => page.data) ?? [];

  const { sentinelRef, isPaused, resume } = useInfiniteScroll(
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  );
  const listRef = useRef<HTMLUListElement>(null);
  const listStyle = overrideListStyle ?? preferredListStyle;

  // Pictures opened from this list let the modal navigate through it.
  const modalList = disableNavigationInModal ? null : filter;

  const handleFetchMore = () => {
    const items = listRef.current?.querySelectorAll<HTMLElement>(
      '[tabindex], a, button',
    );
    if (items && items.length > 0) {
      items[items.length - 1].focus();
    }
    resume();
  };

  if (isPending) {
    return listStyle === 'highlightVote' ? (
      <LoadingAnimationCircle className="my-32" />
    ) : listStyle === 'queue' ? (
      <LoadingAnimationCircle className="my-8" />
    ) : (
      <PictureListSkeleton count={listStyle === 'row' ? 3 : undefined} />
    );
  }

  if (emptyMessage && pictures.length === 0) {
    return (
      <p className="text-sp-gray-500 dark:text-sp-gray-400">{emptyMessage}</p>
    );
  }

  if (listStyle === 'row') {
    // The sentinel sits at the row's end, so scrolling sideways fetches more
    return (
      <ModalListContext value={modalList}>
        <ul
          ref={listRef}
          className="flex gap-1.5 overflow-x-auto pb-2 list-none"
        >
          {pictures.map((picture) => (
            <li
              key={pictureKey(picture)}
              className="list-none shrink-0 w-[calc((100%-0.375rem)/2)] sm:w-[calc((100%-0.75rem)/3)]"
            >
              <PictureIcon data={picture} />
            </li>
          ))}
          {hasNextPage && (
            <li className="list-none shrink-0">
              <div
                ref={sentinelRef}
                className="h-full min-w-40 flex items-center justify-center"
              >
                {isFetchingNextPage && <LoadingAnimationCircle />}
                {isPaused && !isFetchingNextPage && (
                  <Button
                    icon={faPlay}
                    variant="blue"
                    text="Fetch more"
                    onClick={handleFetchMore}
                  />
                )}
              </div>
            </li>
          )}
        </ul>
      </ModalListContext>
    );
  }

  return (
    <ModalListContext value={modalList}>
      {listStyle == 'grid' ? (
        <ul
          ref={listRef}
          className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 list-none"
        >
          {pictures.map((picture) => (
            <li key={pictureKey(picture)} className="list-none">
              <PictureIcon data={picture} />
            </li>
          ))}
        </ul>
      ) : listStyle == 'queue' ? (
        <ul ref={listRef} className="flex flex-col gap-2 list-none">
          {pictures.map((picture) => (
            <li key={pictureKey(picture)} className="list-none">
              <QueuedPictureRow data={picture} />
            </li>
          ))}
        </ul>
      ) : listStyle == 'list' ? (
        <ul ref={listRef} className="flex flex-col gap-4 list-none">
          {pictures.map((picture) => (
            <li key={pictureKey(picture)} className="list-none">
              <PictureCard data={picture} />
            </li>
          ))}
        </ul>
      ) : (
        listStyle == 'highlightVote' &&
        pictures.map((picture) => (
          <li key={pictureKey(picture)} className="list-none">
            <HighlightSubmission data={picture} />
          </li>
        ))
      )}
      {/* Below the list while more pages exist, triggers fetch on infinite scroll */}
      {hasNextPage && (
        <div
          ref={sentinelRef}
          className="h-48 flex items-center justify-center"
        >
          {isFetchingNextPage && <LoadingAnimationCircle />}
          {isPaused && !isFetchingNextPage && (
            <Button
              icon={faPlay}
              variant="blue"
              text="Fetch more"
              onClick={handleFetchMore}
            />
          )}
        </div>
      )}
    </ModalListContext>
  );
};

export default PictureList;
