import {
  pictureCategories,
  type PictureCategoryValue,
  type PictureSubcategoryValue,
} from '@simpictures/shared';

export const pictureCategoryValues = pictureCategories.map((cat) => cat.value);

export function getSubcategoryOptions(category: PictureCategoryValue) {
  return (
    pictureCategories.find((cat) => cat.value === category)?.subcategories ?? []
  );
}

// Picker values pair the category with the subcategory, as subcategory values
// repeat across categories (ramp).
export const toCategoryOptionValue = (
  category: PictureCategoryValue,
  subcategory: PictureSubcategoryValue,
) => `${category}:${subcategory}`;

export function parseCategoryOptionValue(value: string) {
  const [category, subcategory] = value.split(':');
  return {
    category: category as PictureCategoryValue,
    subcategory: subcategory as PictureSubcategoryValue,
  };
}

// Every subcategory, grouped under its category, for a single picker.
export const categoryOptionGroups = pictureCategories.map((cat) => ({
  label: cat.label,
  items: cat.subcategories.map(({ value, label }) => ({
    value: toCategoryOptionValue(cat.value, value),
    label,
  })),
}));

export function getSubcategoryLabel(
  category: PictureCategoryValue,
  subcategory: PictureSubcategoryValue,
): string {
  const cat = pictureCategories.find((c) => c.value === category);
  return (
    cat?.subcategories.find((s) => s.value === subcategory)?.label ??
    subcategory
  );
}

export function findSubcategoryLabel(value: string): string {
  for (const cat of pictureCategories) {
    const sub = cat.subcategories.find((s) => s.value === value);
    if (sub) return sub.label;
  }
  return value;
}

export function isAircraftRequired(category: PictureCategoryValue): boolean {
  return (
    pictureCategories.find((cat) => cat.value === category)?.aircraftRequired ??
    false
  );
}

export function isLocationRequired(category: PictureCategoryValue): boolean {
  return (
    pictureCategories.find((cat) => cat.value === category)?.locationRequired ??
    false
  );
}
