'use client';

import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronDown } from '@fortawesome/free-solid-svg-icons';
import { pictureCategories } from '@simpictures/shared';
import StyledCheckbox from '@/components/common/Checkbox';
import { cn } from '@/lib/utils/cn';
import type { CategorySelection } from '@/schemas/pictureList.schema';
import {
  categoryCheckState,
  isSubcategoryChecked,
  toggleCategory,
  toggleSubcategory,
} from './categorySelections';
import { toggleValue } from './pictureListOptions';

const mutedText = 'text-sp-gray-500 dark:text-sp-gray-400';

/** Whole categories with their subcategories folded under them. */
const CategoryFilter = ({
  selections,
  onChange,
}: {
  selections: CategorySelection[];
  onChange: (selections: CategorySelection[]) => void;
}) => {
  // Categories picked in part start open, so their picks are visible.
  const [open, setOpen] = useState(
    () =>
      new Set(
        pictureCategories
          .filter((cat) => categoryCheckState(selections, cat.value) === 'some')
          .map((cat) => cat.value),
      ),
  );

  return (
    <ul className="list-none">
      {pictureCategories.map((cat) => {
        const state = categoryCheckState(selections, cat.value);
        const isOpen = open.has(cat.value);
        const checkedCount = cat.subcategories.filter((sub) =>
          isSubcategoryChecked(selections, cat.value, sub.value),
        ).length;
        const listId = `picture-filter-subcategories-${cat.value}`;
        return (
          <li key={cat.value} className="list-none">
            <div className="flex items-start gap-2">
              <StyledCheckbox
                id={`picture-filter-category-${cat.value}`}
                checked={state === 'all'}
                onChange={() => onChange(toggleCategory(selections, cat.value))}
                className="flex-1"
              >
                {cat.label}
                {state === 'some' && (
                  <span className={mutedText}>
                    {' '}
                    ({checkedCount} of {cat.subcategories.length} selected)
                  </span>
                )}
              </StyledCheckbox>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={listId}
                aria-label={`${isOpen ? 'Hide' : 'Show'} ${cat.label} subcategories`}
                className={cn('px-2 cursor-pointer', mutedText)}
                onClick={() =>
                  setOpen((prev) => new Set(toggleValue([...prev], cat.value)))
                }
              >
                <FontAwesomeIcon
                  aria-hidden="true"
                  icon={faChevronDown}
                  className={cn('transition-transform', isOpen && 'rotate-180')}
                />
              </button>
            </div>
            {isOpen && (
              <ul id={listId} className="list-none pl-9">
                {cat.subcategories.map((sub) => (
                  <li key={sub.value} className="list-none">
                    <StyledCheckbox
                      id={`picture-filter-subcategory-${cat.value}-${sub.value}`}
                      checked={isSubcategoryChecked(
                        selections,
                        cat.value,
                        sub.value,
                      )}
                      onChange={() =>
                        onChange(
                          toggleSubcategory(selections, cat.value, sub.value),
                        )
                      }
                    >
                      {sub.label}
                    </StyledCheckbox>
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
};

export default CategoryFilter;
