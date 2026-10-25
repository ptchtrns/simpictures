'use client';

import { usePictureList, useListStyle } from './PictureListProvider';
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

const PictureList = ({
  filter,
  overrideListStyle,
  disableNavigationInModal = false,
  initialData,
}: {
  filter: PicturesFilter;
  overrideListStyle?: ListStyle;
  disableNavigationInModal?: boolean;
  /** Server-fetched first page for this filter, streamed in as a promise. */
  initialData?: Promise<PictureListResponse>;
}) => {
  const { activateList } = usePictureList();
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

  // Opening a picture from this list lets the modal navigate through it.
  const handleClickCapture = disableNavigationInModal
    ? undefined
    : () => activateList(filter);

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
    ) : (
      <PictureListSkeleton />
    );
  }

  return (
    <>
      {listStyle == 'grid' ? (
        <ul
          ref={listRef}
          className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 list-none"
          onClickCapture={handleClickCapture}
        >
          {pictures.map((picture) => (
            <li key={pictureKey(picture)} className="list-none">
              <PictureIcon data={picture} />
            </li>
          ))}
        </ul>
      ) : listStyle == 'list' ? (
        <ul
          ref={listRef}
          className="flex flex-col gap-4 list-none"
          onClickCapture={handleClickCapture}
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
      {/* Element located below the list, which triggers fetch on infinite scroll */}
      <div ref={sentinelRef} className="h-48 flex items-center justify-center">
        {isFetchingNextPage && <LoadingAnimationCircle />}
        {isPaused && hasNextPage && !isFetchingNextPage && (
          <Button
            icon={faPlay}
            variant="blue"
            text="Fetch more"
            onClick={handleFetchMore}
          />
        )}
      </div>
    </>
  );
};

export default PictureList;
