import {
  faArrowDownWideShort,
  faArrowUpWideShort,
  faHeart,
  faUpload,
  type IconDefinition,
} from '@fortawesome/free-solid-svg-icons';
import {
  pictureCategories,
  type PictureCategoryValue,
  type PictureSubcategoryValue,
} from '@simpictures/shared';
import {
  normalizeCategorySelections,
  picturesFilterDefaults,
  splitCategorySelection,
  type CategorySelection,
  type PictureLicenseFilter,
  type PictureRatio,
  type PicturesFilter,
  type PicturesFilterKey,
  type SortBy,
  type SortOrder,
} from '@/schemas/pictureList.schema';
import {
  getSubcategoryLabel,
  getSubcategoryOptions,
} from '@/lib/utils/pictureCategoryFields';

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

export const pictureSortOptions = {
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

/** Sort options of the status tab feeds, upload time only for the author. */
export const feedSortOptions = (sameUserMode: boolean): PictureSortOption[] =>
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

export const catalogSortOptions: readonly PictureSortOption[] = [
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
export const withOfferedSort = (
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
export const pictureFilterFields = [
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

/** URL fields of the status tab feeds, home and member pages. */
export const feedUrlKeys = [
  'status',
  'sortBy',
  'order',
  ...pictureFilterFields,
] as const satisfies readonly PicturesFilterKey[];

/**
 * URL fields of the lists on catalog pages, always published pictures. Only
 * the filters offered, the one the entry fixes stays out of the URL.
 */
export const catalogUrlKeys = (
  fields: readonly PictureFilterField[],
): PicturesFilterKey[] => ['sortBy', 'order', ...fields];

/**
 * How many values the viewer's filters hold, for the filter button. Fields
 * the page fixes, e.g. the airline of an airline page, are not counted.
 */
export const activeFilterCount = (
  filter: PicturesFilter,
  fields: readonly PictureFilterField[] = pictureFilterFields,
) =>
  fields.reduce((total, field) => {
    const value = filter[field];
    if (Array.isArray(value)) return total + value.length;
    return total + (value ? 1 : 0);
  }, 0);

/** The filter without the viewer's filters, keeping its order and status. */
export const clearedFilters = (
  filter: PicturesFilter,
  fields: readonly PictureFilterField[] = pictureFilterFields,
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

/*
 * Category checkboxes. A category is checked when all of its subcategories
 * are, and checking a subcategory of a fully checked category unchecks the
 * rest of it.
 */

export type CategoryCheckState = 'all' | 'some' | 'none';

export const categoryCheckState = (
  selections: readonly CategorySelection[],
  category: PictureCategoryValue,
): CategoryCheckState =>
  selections.includes(category)
    ? 'all'
    : selections.some(
          (selection) =>
            splitCategorySelection(selection).category === category,
        )
      ? 'some'
      : 'none';

export const isSubcategoryChecked = (
  selections: readonly CategorySelection[],
  category: PictureCategoryValue,
  subcategory: PictureSubcategoryValue,
) =>
  selections.includes(category) ||
  selections.includes(`${category}:${subcategory}`);

/** Checks every subcategory of the category, or none once all were. */
export const toggleCategory = (
  selections: readonly CategorySelection[],
  category: PictureCategoryValue,
): CategorySelection[] => {
  const others = selections.filter(
    (selection) => splitCategorySelection(selection).category !== category,
  );
  return categoryCheckState(selections, category) === 'all'
    ? others
    : normalizeCategorySelections([...others, category]);
};

export const toggleSubcategory = (
  selections: readonly CategorySelection[],
  category: PictureCategoryValue,
  subcategory: PictureSubcategoryValue,
): CategorySelection[] => {
  const value: CategorySelection = `${category}:${subcategory}`;
  if (selections.includes(category)) {
    // Spells the whole category out as its subcategories but this one.
    const rest = getSubcategoryOptions(category)
      .filter((sub) => sub.value !== subcategory)
      .map((sub): CategorySelection => `${category}:${sub.value}`);
    return normalizeCategorySelections([
      ...selections.filter((selection) => selection !== category),
      ...rest,
    ]);
  }
  return normalizeCategorySelections(toggleValue(selections, value));
};

/** Label of a selection, the subcategory with its category. */
export const categorySelectionLabel = (selection: CategorySelection) => {
  const { category, subcategory } = splitCategorySelection(selection);
  const categoryLabel =
    pictureCategories.find((cat) => cat.value === category)?.label ?? category;
  return subcategory
    ? `${categoryLabel}: ${getSubcategoryLabel(category, subcategory)}`
    : categoryLabel;
};
