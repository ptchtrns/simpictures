'use client';

import { ListStyle, usePictureList } from './PictureListProvider';
import Masonry, { ResponsiveMasonry } from 'react-responsive-masonry';
import PictureIcon from './PictureIcon';
import { useInfiniteScroll } from '@/hooks/useInfiniteScroll';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import PictureCard from './PictureCard';
import { useEffect } from 'react';
import SubmissionPictureCard from './SubmissionPicture';
import { PicturesFilter } from '@/lib/pictures/getPictureList';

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
  const sentinelRef = useInfiniteScroll(
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  );
  const listStyle = overrrideListStyle ?? contextListStyle;
  return (
    <>
      {listStyle == 'masonry' ? (
        <ResponsiveMasonry columnsCountBreakPoints={{ 350: 2, 900: 3 }}>
          <Masonry gutter="6px">
            {pictureListItems.map((picture, index) => {
              return (
                <PictureIcon
                  key={picture.id.toString() + '-' + index}
                  data={picture}
                />
              );
            })}
          </Masonry>
        </ResponsiveMasonry>
      ) : (
        listStyle == 'list' && (
          <div className="flex flex-col gap-4">
            {orderedPictures.map((picture, index) =>
              filter.status === 'unscreened' ? (
                <SubmissionPictureCard
                  id={picture.id}
                  data={picture}
                  key={`picture-full-${index}`}
                />
              ) : (
                <PictureCard data={picture} key={`picture-full-${index}`} />
              ),
            )}
          </div>
        )
      )}
      {/* Element located below the list, which triggers fetch on infinite scroll */}
      <div ref={sentinelRef} className="h-48 flex items-center justify-center">
        {isFetchingNextPage && <LoadingAnimationCircle />}
      </div>
    </>
  );
};

export default PictureList;
