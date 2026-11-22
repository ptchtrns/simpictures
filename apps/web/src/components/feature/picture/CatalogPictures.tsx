'use client';

import { Suspense, useRef } from 'react';
import type { PicturesFilter } from '@/schemas/pictureList.schema';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import PictureList from './PictureList';
import PictureListSkeleton from './PictureListSkeleton';
import PictureListControls from './PictureListControls';
import ActiveFilterChips from './ActiveFilterChips';
import {
  activeFilterCount,
  catalogUrlKeys,
  pictureSortOptions,
  type PictureFilterField,
} from './pictureListOptions';
import { usePicturesFilterUrl } from './usePicturesFilterUrl';

const sortOptions = [
  pictureSortOptions.newest,
  pictureSortOptions.oldest,
  pictureSortOptions.mostLiked,
];

const heading = <h2 className="text-lg font-bold flex-1">Pictures</h2>;

/** Placeholder while the list reads its filter from the URL. */
export const CatalogPicturesSkeleton = () => (
  <>
    <div className="flex items-center mt-2 min-h-12">{heading}</div>
    <PictureListSkeleton />
  </>
);

/**
 * Published pictures of a catalog entry, with sort and filters kept in the
 * URL. Reads the URL, so it renders inside a Suspense boundary.
 */
const CatalogPictures = ({
  baseFilter,
  fields,
  flightsims,
}: {
  /** The entry the pictures belong to, e.g. the airline. */
  baseFilter: PicturesFilter;
  /** Filters to offer, leaving out the one the entry fixes. */
  fields?: readonly PictureFilterField[];
  flightsims: FlightsimOption[];
}) => {
  const rowRef = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = usePicturesFilterUrl(
    { ...baseFilter, status: 'published' },
    catalogUrlKeys,
  );

  return (
    <>
      <div ref={rowRef} className="flex items-center mt-2">
        {heading}
        <PictureListControls
          panelAnchor={rowRef}
          filter={filter}
          onChange={setFilter}
          sortOptions={sortOptions}
          fields={fields}
          flightsims={flightsims}
        />
      </div>
      <ActiveFilterChips
        filter={filter}
        onChange={setFilter}
        flightsims={flightsims}
      />
      <Suspense fallback={<PictureListSkeleton />}>
        <PictureList
          filter={filter}
          keepPreviousWhileLoading
          emptyMessage={
            activeFilterCount(filter) > 0
              ? 'No pictures match these filters.'
              : undefined
          }
        />
      </Suspense>
    </>
  );
};

export default CatalogPictures;
