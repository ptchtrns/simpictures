'use client';

import { ListStyle, usePictureList } from './PictureListProvider';

import PictureIcon from './PictureIcon';
import { useInfiniteScroll } from '@/lib/hooks/useInfiniteScroll';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import PictureCard from './PictureCard';
import { useEffect, useRef } from 'react';
import { PicturesFilter } from '@/db/queries/pictures';
import { Button } from '@/components/common/Button';
import { faPlay } from '@fortawesome/free-solid-svg-icons';
import HighlightSubmission from '../moderation/HighlightSubmission';

const PictureList = ({
  originUrl,
  filter,
  overrrideListStyle,
  disableNavigationInModal = false,
  totalModerators,
}: {
  originUrl: string;
  filter: PicturesFilter;
  overrrideListStyle?: ListStyle;
  disableNavigationInModal?: boolean;
  totalModerators?: number;
}) => {
  const {
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    pictureListItems,
    orderedPictures,
    listStyle: contextListStyle,
    setFilter,
    setOriginUrl,
    setDisableNavigationInModal,
  } = usePictureList();
  useEffect(() => {
    setOriginUrl(originUrl);
    setFilter(filter);
    setDisableNavigationInModal(disableNavigationInModal);
  }, [
    originUrl,
    filter,
    setFilter,
    setOriginUrl,
    setDisableNavigationInModal,
    disableNavigationInModal,
  ]);
  const { sentinelRef, isPaused, resume } = useInfiniteScroll(
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  );
  const listRef = useRef<HTMLUListElement>(null);
  const listStyle = overrrideListStyle ?? contextListStyle;

  const handleFetchMore = () => {
    const items = listRef.current?.querySelectorAll<HTMLElement>(
      '[tabindex], a, button',
    );
    if (items && items.length > 0) {
      items[items.length - 1].focus();
    }
    resume();
  };
  return (
    <>
      {listStyle == 'masonry' ? (
        <ul
          ref={listRef}
          className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 list-none"
        >
          {pictureListItems.map((picture, index) => (
            <li key={picture.id.toString() + '-' + index} className="list-none">
              <PictureIcon data={picture} />
            </li>
          ))}
        </ul>
      ) : listStyle == 'list' ? (
        <ul ref={listRef} className="flex flex-col gap-4 list-none">
          {orderedPictures.map((picture, index) => (
            <li key={`picture-full-${index}`} className="list-none">
              <PictureCard data={picture} />
            </li>
          ))}
        </ul>
      ) : (
        listStyle == 'highlightVote' &&
        orderedPictures.map((picture, index) => (
          <li key={`picture-full-${index}`} className="list-none">
            <HighlightSubmission
              data={picture}
              totalModerators={totalModerators ?? 0}
            />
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
