import {
  faArrowDownWideShort,
  faArrowUpWideShort,
  faHeart,
  faUpload,
  type IconDefinition,
} from '@fortawesome/free-solid-svg-icons';
import {
  picturesFilterDefaults,
  picturesFilterId,
  type PictureLicenseFilter,
  type PictureRatio,
  type PicturesFilter,
  type PicturesFilterKey,
  type SortBy,
  type SortOrder,
} from '@/schemas/pictureList.schema';

/*
 * Options the picture list controls offer. Shared by the server pages, which
 * read the same URL fields to render the first page, and the client.
 */

export type PictureSortOption = {
  id: string;
  label: string;
  icon: IconDefinition;
  sortBy: SortBy;
  order: SortOrder;
};

const pictureSortOptions = {
  newest: {
    id: 'newest',
    label: 'Newest',
    icon: faArrowDownWideShort,
    sortBy: 'acceptedAt',
    order: 'desc',
  },
  oldest: {
    id: 'oldest',
    label: 'Oldest',
    icon: faArrowUpWideShort,
    sortBy: 'acceptedAt',
    order: 'asc',
  },
  // Upload time rather than publishing time, for the author and staff.
  newestUploads: {
    id: 'newestUploads',
    label: 'Newest uploads',
    icon: faUpload,
    sortBy: 'createdAt',
    order: 'desc',
  },
  mostLiked: {
    id: 'mostLiked',
    label: 'Most liked',
    icon: faHeart,
    sortBy: 'likes',
    order: 'desc',
  },
} as const satisfies Record<string, PictureSortOption>;

// Upload time only for the author and staff.
const feedSortOptions = (sameUserMode: boolean): PictureSortOption[] =>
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

const catalogSortOptions: readonly PictureSortOption[] = [
  pictureSortOptions.newest,
  pictureSortOptions.oldest,
  pictureSortOptions.mostLiked,
];

/** Option matching the filter's order, the first option when none does. */
export const currentSortOption = (
  filter: PicturesFilter,
  options: readonly PictureSortOption[],
) =>
  options.find(
    (option) =>
      option.sortBy === (filter.sortBy ?? picturesFilterDefaults.sortBy) &&
      option.order === (filter.order ?? picturesFilterDefaults.order),
  ) ?? options[0];

/**
 * The filter ordered by one of the options, the first one when the URL asks
 * for an order the page does not offer, so the list matches its sort label.
 */
const withOfferedSort = (
  filter: PicturesFilter,
  options: readonly PictureSortOption[],
): PicturesFilter => {
  const sort = currentSortOption(filter, options);
  const sortBy = filter.sortBy ?? picturesFilterDefaults.sortBy;
  const order = filter.order ?? picturesFilterDefaults.order;
  return sort.sortBy === sortBy && sort.order === order
    ? filter
    : { ...filter, sortBy: sort.sortBy, order: sort.order };
};

// Filters a viewer can set on a list, the rest are fixed by the page.
const pictureFilterFields = [
  'categories',
  'flightsimIds',
  'airlineIds',
  'locationAirportIcaos',
  'departureAirportIcaos',
  'arrivalAirportIcaos',
  'aircraftTypeDesignators',
  'aircraftRegistration',
  'aspectRatios',
  'licenses',
] as const satisfies readonly PicturesFilterKey[];
export type PictureFilterField = (typeof pictureFilterFields)[number];

/*
 * What a picture list offers, built once per page and passed whole to its
 * controls, so the filter button, the panel, the chips and the URL always
 * agree on which filters the viewer can set.
 */
export type PictureListConfig = {
  /** Filters the viewer can set, the page fixes the rest. */
  fields: readonly PictureFilterField[];
  sortOptions: readonly PictureSortOption[];
  /** Filter fields read from and written to the page URL. */
  urlKeys: readonly PicturesFilterKey[];
};

/** Status tab feeds of the home and member pages. */
export const feedListConfig = (sameUserMode: boolean): PictureListConfig => ({
  fields: pictureFilterFields,
  sortOptions: feedSortOptions(sameUserMode),
  urlKeys: ['status', 'sortBy', 'order', ...pictureFilterFields],
});

/**
 * Published pictures of a catalog entry. The filters in `base` are the
 * entry's, as are `implied` ones it fixes without a filter of its own, e.g.
 * an addon's aircraft types. Neither is offered to the viewer.
 */
export const catalogListConfig = (
  base: PicturesFilter,
  implied: readonly PictureFilterField[] = [],
): PictureListConfig => {
  const fields = pictureFilterFields.filter(
    (field) => base[field] === undefined && !implied.includes(field),
  );
  return {
    fields,
    sortOptions: catalogSortOptions,
    urlKeys: ['sortBy', 'order', ...fields],
  };
};

/**
 * The filter a list shows: the URL's with the page's fixed fields over it,
 * ordered by an offered sort. The server and the client read it the same way.
 */
export const listFilter = (
  urlFilter: PicturesFilter,
  base: PicturesFilter,
  config: PictureListConfig,
) => withOfferedSort({ ...urlFilter, ...base }, config.sortOptions);

/** Whether the viewer left the page's list as it is, unfiltered and unsorted. */
export const isDefaultList = (filter: PicturesFilter, base: PicturesFilter) =>
  picturesFilterId(filter) === picturesFilterId(base);

/** How many values the viewer's filters hold, for the filter button. */
export const activeFilterCount = (
  filter: PicturesFilter,
  fields: readonly PictureFilterField[],
) =>
  fields.reduce((total, field) => {
    const value = filter[field];
    if (Array.isArray(value)) return total + value.length;
    return total + (value ? 1 : 0);
  }, 0);

/** The filter without the viewer's filters, keeping its order and status. */
export const clearedFilters = (
  filter: PicturesFilter,
  fields: readonly PictureFilterField[],
): PicturesFilter => ({
  ...filter,
  ...Object.fromEntries(fields.map((field) => [field, undefined])),
});

/** The list with the value added, or removed when it is already there. */
export const toggleValue = <T>(values: readonly T[] | undefined, value: T) =>
  values?.includes(value)
    ? values.filter((item) => item !== value)
    : [...(values ?? []), value];

export const pictureRatioLabels: Record<PictureRatio, string> = {
  '16/9': '16:9',
  '16/10': '16:10',
  '3/2': '3:2',
};

export const pictureLicenseLabels: Record<PictureLicenseFilter, string> = {
  cc_by_nd: 'Creative Commons BY-ND 4.0',
  all_rights_reserved: 'All Rights Reserved',
};
