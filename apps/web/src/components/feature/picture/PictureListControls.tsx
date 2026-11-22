'use client';

import type { RefObject } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFilter } from '@fortawesome/free-solid-svg-icons';
import { Toolbar } from '@/components/common/Tabs';
import {
  DropdownMenu,
  DropdownMenuButtonOption,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/common/Dropdown';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/common/Popover';
import { cn } from '@/lib/utils/cn';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import type { PicturesFilter } from '@/schemas/pictureList.schema';
import PictureFilters from './PictureFilters';
import type { AirlineName } from './usePublishedAirlineNames';
import {
  activeFilterCount,
  currentSortOption,
  pictureFilterFields,
  type PictureFilterField,
  type PictureSortOption,
} from './pictureListOptions';

// Matches ToolbarButton, which cannot act as a menu or popover trigger.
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
  panelAnchor,
}: {
  filter: PicturesFilter;
  onChange: (filter: PicturesFilter) => void;
  sortOptions: readonly PictureSortOption[];
  fields?: readonly PictureFilterField[];
  flightsims: FlightsimOption[];
  /** Airline names already looked up for the filter in the page URL. */
  knownAirlines?: AirlineName[];
  /** Row the filter panel lines up with, the filter button by default. */
  panelAnchor?: RefObject<HTMLElement | null>;
}) => {
  const sort = currentSortOption(filter, sortOptions);
  const isDefaultSort = sort === sortOptions[0];
  const filterCount = activeFilterCount(filter, fields);

  return (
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
      <Popover>
        <PopoverTrigger
          aria-label={
            filterCount > 0 ? `Filters, ${filterCount} set` : 'Filters'
          }
          className={cn(
            controlClassName,
            filterCount > 0 ? setClassName : idleClassName,
          )}
        >
          <FontAwesomeIcon
            aria-hidden="true"
            icon={faFilter}
            className="text-lg"
          />
          {filterCount > 0 && <span aria-hidden="true">{filterCount}</span>}
        </PopoverTrigger>
        <PopoverContent className="w-96" anchor={panelAnchor} alignOffset={8}>
          <PictureFilters
            filter={filter}
            onChange={onChange}
            fields={fields}
            flightsims={flightsims}
            knownAirlines={knownAirlines}
          />
        </PopoverContent>
      </Popover>
    </Toolbar>
  );
};

export default PictureListControls;
