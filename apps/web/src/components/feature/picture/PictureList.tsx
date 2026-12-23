'use client';

import { useListStyle } from './ListStyleProvider';
import { ModalListContext } from './PictureLink';
import {
  pictureKey,
  picturesQueryOptions,
  type PictureListResponse,
} from './pictureQueries';
import type { ListStyle } from '@/lib/utils/listStyle';

import AnonymousPictureIcon from './AnonymousPictureIcon';
import PictureIcon from './PictureIcon';
import { useInfiniteScroll } from '@/lib/hooks/useInfiniteScroll';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import PictureCard from './PictureCard';
import PictureListSkeleton from './PictureListSkeleton';
import { use, useRef } from 'react';
import Link from 'next/link';
import { pagePath as pagePathOf } from '@/lib/utils/pageMetadata';
import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import type { PicturesFilter } from '@/schemas/pictureList.schema';
import { cn } from '@/lib/utils/cn';
import InfiniteScrollSentinel from '@/components/common/InfiniteScrollSentinel';
import HighlightSubmission from '../moderation/HighlightSubmission';
import QueuedPictureRow from '../moderation/QueuedPictureRow';

const PictureList = ({
  filter,
  overrideListStyle,
  disableNavigationInModal = false,
  initialData,
  pagePath,
  emptyMessage,
  keepPreviousWhileLoading = false,
  anonymous = false,
}: {
  filter: PicturesFilter;
  overrideListStyle?: ListStyle;
  disableNavigationInModal?: boolean;
  /** Server-fetched first page for this filter, streamed in as a promise. */
  initialData?: Promise<PictureListResponse>;
  /** URL whose pages the list continues on, links to them when set. */
  pagePath?: string;
  /** Shown instead of an empty list. */
  emptyMessage?: string;
  /**
   * Keeps the last list on screen, dimmed, until a changed filter's own
   * arrives. Off where the old pictures could be mistaken for the new ones.
   */
  keepPreviousWhileLoading?: boolean;
  /** Hides the authors in the row style, pictures open in fullscreen. */
  anonymous?: boolean;
}) => {
  const [preferredListStyle] = useListStyle();
  const initialPage = initialData ? use(initialData) : undefined;

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isPending,
    isPlaceholderData,
  } = useInfiniteQuery({
    ...picturesQueryOptions(filter, initialPage?.startCursor),
    initialData: initialPage && {
      pages: [initialPage],
      pageParams: [initialPage.startCursor],
    },
    placeholderData: keepPreviousWhileLoading ? keepPreviousData : undefined,
  });
  const pictures = data?.pages.flatMap((page) => page.data) ?? [];

  const firstPage = initialPage?.page ?? 1;

  // The previous filter's pages are not this query's to continue.
  const canFetchMore = hasNextPage && !isPlaceholderData;
  const { sentinelRef, isPaused, resume } = useInfiniteScroll(
    fetchNextPage,
    canFetchMore,
    isFetchingNextPage,
  );
  const listRef = useRef<HTMLUListElement>(null);
  const listStyle = overrideListStyle ?? preferredListStyle;
  const loadingClassName = cn(
    'transition-opacity',
    isPlaceholderData && 'opacity-50 pointer-events-none',
  );

  // Pictures opened from this list let the modal navigate through it. The
  // previous filter's pictures shown while loading are not in that list.
  const modalList =
    disableNavigationInModal || isPlaceholderData ? null : filter;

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

  if (emptyMessage && pictures.length === 0 && !isPlaceholderData) {
    return (
      <p className="text-sp-gray-500 dark:text-sp-gray-400">{emptyMessage}</p>
    );
  }

  if (listStyle === 'row') {
    // The sentinel sits at the row's end, so scrolling sideways fetches more.
    // Inline-size containment keeps the loaded pictures from widening the
    // row's ancestors, the row scrolls within the width it is given.
    return (
      <ModalListContext value={modalList}>
        <ul
          ref={listRef}
          aria-busy={isPlaceholderData}
          className={cn(
            'flex gap-1.5 overflow-x-auto pb-2 list-none [contain:inline-size]',
            loadingClassName,
          )}
        >
          {pictures.map((picture) => (
            <li
              key={pictureKey(picture)}
              className="list-none shrink-0 w-[calc((100%-0.375rem)/2)] sm:w-[calc((100%-0.75rem)/3)]"
            >
              {anonymous ? (
                <AnonymousPictureIcon data={picture} />
              ) : (
                <PictureIcon data={picture} />
              )}
            </li>
          ))}
          {canFetchMore && (
            <li className="list-none shrink-0">
              <InfiniteScrollSentinel
                sentinelRef={sentinelRef}
                isFetching={isFetchingNextPage}
                isPaused={isPaused}
                onFetchMore={handleFetchMore}
                className="h-full min-w-40"
              />
            </li>
          )}
        </ul>
      </ModalListContext>
    );
  }

  return (
    <ModalListContext value={modalList}>
      {pagePath && firstPage > 1 && (
        <Link
          href={pagePathOf(pagePath, firstPage - 1)}
          className="link-underline block w-fit mb-3"
        >
          Previous page
        </Link>
      )}
      {listStyle == 'grid' ? (
        <ul
          ref={listRef}
          aria-busy={isPlaceholderData}
          className={cn(
            'grid grid-cols-2 gap-1.5 sm:grid-cols-3 list-none',
            loadingClassName,
          )}
        >
          {pictures.map((picture) => (
            <li key={pictureKey(picture)} className="list-none">
              <PictureIcon data={picture} />
            </li>
          ))}
        </ul>
      ) : listStyle == 'queue' ? (
        <ul
          ref={listRef}
          aria-busy={isPlaceholderData}
          className={cn('flex flex-col gap-2 list-none', loadingClassName)}
        >
          {pictures.map((picture) => (
            <li key={pictureKey(picture)} className="list-none">
              <QueuedPictureRow data={picture} />
            </li>
          ))}
        </ul>
      ) : listStyle == 'list' ? (
        <ul
          ref={listRef}
          aria-busy={isPlaceholderData}
          className={cn('flex flex-col gap-4 list-none', loadingClassName)}
        >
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
      {canFetchMore && (
        <InfiniteScrollSentinel
          sentinelRef={sentinelRef}
          isFetching={isFetchingNextPage}
          isPaused={isPaused}
          onFetchMore={handleFetchMore}
          nextPageHref={
            pagePath &&
            pagePathOf(pagePath, firstPage + (data?.pages.length ?? 1))
          }
          className="h-48"
        />
      )}
    </ModalListContext>
  );
};

export default PictureList;
