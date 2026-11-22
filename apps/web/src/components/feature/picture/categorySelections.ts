import {
  pictureCategories,
  type PictureCategoryValue,
  type PictureSubcategoryValue,
} from '@simpictures/shared';
import {
  normalizeCategorySelections,
  splitCategorySelection,
  type CategorySelection,
} from '@/schemas/pictureList.schema';
import {
  getSubcategoryLabel,
  getSubcategoryOptions,
} from '@/lib/utils/pictureCategoryFields';
import { toggleValue } from './pictureListOptions';

/*
 * Category checkboxes. A category is checked when all of its subcategories
 * are, and checking a subcategory of a fully checked category unchecks the
 * rest of it.
 */

type CategoryCheckState = 'all' | 'some' | 'none';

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
