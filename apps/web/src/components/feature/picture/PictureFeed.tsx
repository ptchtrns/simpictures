'use client';

import { Suspense, use, useRef, useState } from 'react';
import {
  picturesFilterId,
  type PicturesFilter,
} from '@/schemas/pictureList.schema';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import HomeTabs from '../home/HomeTabs';
import MemberTabs from '../member/MemberTabs';
import PictureList from './PictureList';
import PictureListSkeleton from './PictureListSkeleton';
import PictureListControls from './PictureListControls';
import ActiveFilterChips from './ActiveFilterChips';
import type { PictureListResponse } from './pictureQueries';
import {
  activeFilterCount,
  feedUrlKeys,
  pictureSortOptions,
} from './pictureListOptions';
import { usePicturesFilterUrl } from './usePicturesFilterUrl';
import type { AirlineName } from './usePublishedAirlineNames';

type Variant = 'home' | 'member';

const sortOptionsFor = (sameUserMode: boolean) =>
  sameUserMode
    ? [
        pictureSortOptions.newest,
        pictureSortOptions.oldest,
        pictureSortOptions.mostLiked,
        pictureSortOptions.newestUploads,
      ]
    : [
        pictureSortOptions.newest,
        pictureSortOptions.oldest,
        pictureSortOptions.mostLiked,
      ];

/** Placeholder while the feed reads its filter from the URL. */
export const PictureFeedSkeleton = ({
  variant,
  sameUserMode = false,
}: {
  variant: Variant;
  sameUserMode?: boolean;
}) => (
  <>
    {variant === 'home' ? (
      <HomeTabs status="published" onStatusChange={() => {}} />
    ) : (
      <MemberTabs
        sameUserMode={sameUserMode}
        status="published"
        onStatusChange={() => {}}
      />
    )}
    <PictureListSkeleton />
  </>
);

/**
 * Status tabs, sort and filters over a picture list, all kept in the URL.
 * Reads the URL, so it renders inside a Suspense boundary.
 */
const PictureFeed = ({
  variant,
  sameUserMode = false,
  baseFilter,
  initialData,
  flightsims,
  airlineNames,
}: {
  variant: Variant;
  sameUserMode?: boolean;
  /** Fields the page fixes, e.g. the member whose pictures these are. */
  baseFilter: PicturesFilter;
  /** First page for the URL's filter, left unawaited so it streams in. */
  initialData: Promise<PictureListResponse>;
  flightsims: Promise<FlightsimOption[]>;
  /** Names of the airlines in the URL's filter, for its labels. */
  airlineNames: Promise<AirlineName[]>;
}) => {
  const [filter, setFilter] = usePicturesFilterUrl(baseFilter, feedUrlKeys);
  const flightsimOptions = use(flightsims);
  const knownAirlines = use(airlineNames);
  const status = filter.status ?? 'published';

  // Server data is only valid until the filter first changes. Coming back
  // later would otherwise revive it as fresh once its cache entry is collected.
  const filterId = picturesFilterId(filter);
  const [initialFilterId] = useState(filterId);
  const [hasSwitched, setHasSwitched] = useState(false);
  if (!hasSwitched && filterId !== initialFilterId) setHasSwitched(true);

  const topRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const changeFilter = (next: PicturesFilter) => {
    setFilter(next);
    // A change made far down the list shows the list from its start.
    if (topRef.current && topRef.current.getBoundingClientRect().top < 0)
      topRef.current.scrollIntoView({ block: 'start' });
  };

  const controls = (
    <PictureListControls
      filter={filter}
      onChange={changeFilter}
      sortOptions={sortOptionsFor(sameUserMode)}
      flightsims={flightsimOptions}
      knownAirlines={knownAirlines}
      panelAnchor={rowRef}
    />
  );

  return (
    <>
      <div ref={topRef} className="scroll-mt-16" />
      {variant === 'home' ? (
        <HomeTabs
          status={status}
          onStatusChange={(next) => changeFilter({ ...filter, status: next })}
          controls={controls}
          rowRef={rowRef}
        />
      ) : (
        <MemberTabs
          sameUserMode={sameUserMode}
          status={status}
          onStatusChange={(next) => changeFilter({ ...filter, status: next })}
          controls={controls}
          rowRef={rowRef}
        />
      )}
      <ActiveFilterChips
        filter={filter}
        onChange={changeFilter}
        flightsims={flightsimOptions}
        knownAirlines={knownAirlines}
      />
      <Suspense fallback={<PictureListSkeleton />}>
        <PictureList
          filter={filter}
          keepPreviousWhileLoading
          initialData={
            hasSwitched || filterId !== initialFilterId
              ? undefined
              : initialData
          }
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

export default PictureFeed;
