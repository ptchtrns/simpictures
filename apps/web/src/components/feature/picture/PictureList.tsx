'use client';

import { ListStyle, usePictureList } from './PictureListProvider';

import PictureIcon from './PictureIcon';
import { useInfiniteScroll } from '@/lib/hooks/useInfiniteScroll';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import PictureCard from './PictureCard';
import { useEffect, useRef } from 'react';
import SubmissionPictureCard from './SubmissionPicture';
import { PicturesFilter } from '@/repositories/pictures/getPictureList';
import { Button } from '@/components/common/Button';
import { faPlay } from '@fortawesome/free-solid-svg-icons';

const PictureList = ({
  originUrl,
  filter,
  overrrideListStyle,
}: {
  originUrl: string;
  filter: PicturesFilter;
  overrrideListStyle?: ListStyle;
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
  } = usePictureList();
  useEffect(() => {
    setOriginUrl(originUrl);
    setFilter(filter);
  }, [originUrl, filter, setFilter, setOriginUrl]);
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
      ) : (
        listStyle == 'list' && (
          <ul ref={listRef} className="flex flex-col gap-4 list-none">
            {orderedPictures.map((picture, index) =>
              filter.status === 'queued' ? (
                <li key={`picture-full-${index}`} className="list-none">
                  <SubmissionPictureCard id={picture.id} data={picture} />
                </li>
              ) : (
                <li key={`picture-full-${index}`} className="list-none">
                  <PictureCard data={picture} />
                </li>
              ),
            )}
          </ul>
        )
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
