'use client';

import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFilter } from '@fortawesome/free-solid-svg-icons';
import { Toolbar } from '@/components/common/Tabs';
import {
  DropdownMenu,
  DropdownMenuButtonOption,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/common/Dropdown';
import { cn } from '@/lib/utils/cn';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import type { PicturesFilter } from '@/schemas/pictureList.schema';
import PictureFilterModal from './PictureFilterModal';
import type { AirlineName } from './usePublishedAirlineNames';
import {
  activeFilterCount,
  currentSortOption,
  pictureFilterFields,
  type PictureFilterField,
  type PictureSortOption,
} from './pictureListOptions';

// Matches ToolbarButton, which cannot act as a menu trigger.
const controlClassName =
  'relative flex items-center gap-2 py-3 text-sm md:text-base cursor-pointer';
const idleClassName = 'text-sp-gray-500 dark:text-sp-gray-400';
const setClassName = 'text-sp-blue-400';

/** Sort and filter buttons for a picture list toolbar. */
const PictureListControls = ({
  filter,
  onChange,
  sortOptions,
  fields = pictureFilterFields,
  flightsims,
  knownAirlines,
}: {
  filter: PicturesFilter;
  onChange: (filter: PicturesFilter) => void;
  sortOptions: readonly PictureSortOption[];
  fields?: readonly PictureFilterField[];
  flightsims: FlightsimOption[];
  /** Airline names already looked up for the filter in the page URL. */
  knownAirlines?: AirlineName[];
}) => {
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const sort = currentSortOption(filter, sortOptions);
  const isDefaultSort = sort === sortOptions[0];
  const filterCount = activeFilterCount(filter);

  return (
    <>
      <Toolbar gap={4} aria-label="Sort and filter">
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={`Sort, ${sort.label}`}
            className={cn(
              controlClassName,
              isDefaultSort ? idleClassName : setClassName,
            )}
          >
            <FontAwesomeIcon
              aria-hidden="true"
              icon={sort.icon}
              className="text-lg"
            />
            <span className="hidden md:inline">{sort.label}</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            {sortOptions.map((option) => (
              <DropdownMenuButtonOption
                key={option.id}
                icon={option.icon}
                text={option.label}
                active={option === sort}
                onClick={() =>
                  onChange({
                    ...filter,
                    sortBy: option.sortBy,
                    order: option.order,
                  })
                }
              />
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <button
          type="button"
          aria-label={
            filterCount > 0 ? `Filters, ${filterCount} set` : 'Filters'
          }
          className={cn(
            controlClassName,
            filterCount > 0 ? setClassName : idleClassName,
          )}
          onClick={() => setIsFilterOpen(true)}
        >
          <FontAwesomeIcon
            aria-hidden="true"
            icon={faFilter}
            className="text-lg"
          />
          {filterCount > 0 && <span aria-hidden="true">{filterCount}</span>}
        </button>
      </Toolbar>
      <PictureFilterModal
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        filter={filter}
        onChange={onChange}
        fields={fields}
        flightsims={flightsims}
        knownAirlines={knownAirlines}
      />
    </>
  );
};

export default PictureListControls;
