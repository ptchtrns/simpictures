'use client';

import { type ReactNode, Suspense, useMemo, useRef } from 'react';
import type { PicturesFilter } from '@/schemas/pictureList.schema';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import PictureList from './PictureList';
import PictureListSkeleton from './PictureListSkeleton';
import PictureListControls from './PictureListControls';
import ActiveFilterChips from './ActiveFilterChips';
import {
  activeFilterCount,
  catalogListConfig,
  type PictureFilterField,
} from './pictureListOptions';
import { usePicturesFilterUrl } from './usePicturesFilterUrl';

/** A part of the pictures that a link in the summary filters the list to. */
export type SummaryShortcut = {
  /** E.g. "2 taken here". */
  label: string;
  filter: PicturesFilter;
};

const Heading = ({
  summary,
  shortcut,
}: {
  summary?: string;
  shortcut?: ReactNode;
}) => (
  <div className="flex-1 min-w-0">
    <h2 className="text-lg font-bold">Pictures</h2>
    {summary && (
      <p className="text-sp-gray-500 dark:text-sp-gray-400">
        {summary}
        {shortcut && <>, {shortcut}</>}
      </p>
    )}
  </div>
);

/** Placeholder while the list reads its filter from the URL. */
export const CatalogPicturesSkeleton = ({
  summary,
  shortcut,
}: {
  summary?: string;
  shortcut?: SummaryShortcut;
}) => (
  <>
    <div className="flex items-center mt-2 min-h-12">
      <Heading summary={summary} shortcut={shortcut?.label} />
    </div>
    <PictureListSkeleton />
  </>
);

/**
 * Published pictures of a catalog entry, with sort and filters kept in the
 * URL. Reads the URL, so it renders inside a Suspense boundary.
 */
const CatalogPictures = ({
  summary,
  shortcut,
  baseFilter,
  impliedFilters,
  flightsims,
}: {
  /** Totals shown under the heading, regardless of the filters. */
  summary?: string;
  shortcut?: SummaryShortcut;
  /** The entry the pictures belong to, e.g. the airline. */
  baseFilter: PicturesFilter;
  /** Filters the entry fixes without one in `baseFilter`, not offered. */
  impliedFilters?: readonly PictureFilterField[];
  flightsims: FlightsimOption[];
}) => {
  const rowRef = useRef<HTMLDivElement>(null);
  const config = useMemo(
    () => catalogListConfig(baseFilter, impliedFilters),
    [baseFilter, impliedFilters],
  );
  const [filter, setFilter] = usePicturesFilterUrl(
    { ...baseFilter, status: 'published' },
    config,
  );

  return (
    <>
      <div ref={rowRef} className="flex items-center mt-2">
        <Heading
          summary={summary}
          shortcut={
            shortcut && (
              <button
                type="button"
                onClick={() => setFilter({ ...filter, ...shortcut.filter })}
                className="cursor-pointer hover:link-underline"
              >
                {shortcut.label}
              </button>
            )
          }
        />
        <PictureListControls
          panelAnchor={rowRef}
          filter={filter}
          onChange={setFilter}
          config={config}
          flightsims={flightsims}
        />
      </div>
      <ActiveFilterChips
        filter={filter}
        onChange={setFilter}
        config={config}
        flightsims={flightsims}
      />
      <Suspense fallback={<PictureListSkeleton />}>
        <PictureList
          filter={filter}
          keepPreviousWhileLoading
          emptyMessage={
            activeFilterCount(filter, config.fields) > 0
              ? 'No pictures match these filters.'
              : undefined
          }
        />
      </Suspense>
    </>
  );
};

export default CatalogPictures;
