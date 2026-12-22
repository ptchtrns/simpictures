import { type ReactElement, useState } from 'react';
import { Autocomplete } from '@base-ui/react/autocomplete';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import { ComboboxContent, ComboboxList } from '@/components/common/Combobox';
import type { FindCategory } from '@/components/feature/find/findCategories';

/* Categories to search in, listed under the search input while it is used. */
const SearchCategories = ({
  categories,
  inputValue,
  onPick,
  children,
}: {
  categories: FindCategory[];
  inputValue: string;
  onPick: (category: FindCategory) => void;
  // The search input
  children: ReactElement<Record<string, unknown>>;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const query = inputValue.trim();

  return (
    <Autocomplete.Root
      items={categories}
      mode="none"
      open={isOpen}
      onOpenChange={setIsOpen}
      openOnInputClick
      // Enter searches the current category unless the keyboard picked another
      highlightItemOnHover={false}
      // Set by the input itself, so picking a category leaves it as typed
      value={inputValue}
    >
      <Autocomplete.Input render={children} onFocus={() => setIsOpen(true)} />
      {/* Below the input like the header menus, fixed so it doesn't jitter */}
      <ComboboxContent
        positionMethod="fixed"
        sideOffset={8}
        className="min-w-72 drop-shadow-xl border-sp-gray-200 dark:border-sp-gray-600 dark:bg-sp-gray-700 data-[side=bottom]:rounded-t-xl data-[side=bottom]:border-t"
      >
        <ComboboxList className="max-h-(--available-height) p-1.5">
          {(category: FindCategory) => (
            <Autocomplete.Item
              key={category.href}
              value={category}
              onClick={() => onPick(category)}
              className="flex items-center gap-3 px-3 py-2 rounded-xl cursor-pointer select-none outline-hidden text-sp-gray-500 dark:text-sp-gray-400 hover:bg-sp-gray-100 dark:hover:bg-sp-gray-600 data-highlighted:bg-sp-gray-200 dark:data-highlighted:bg-sp-gray-500 dark:data-highlighted:text-sp-gray-200"
            >
              <FontAwesomeIcon
                aria-hidden="true"
                icon={category.icon}
                className="shrink-0 text-sm"
              />
              {query ? (
                <span className="flex min-w-0 gap-1.5">
                  <span className="truncate text-sp-gray-700 dark:text-white">
                    {query}
                  </span>
                  <span className="shrink-0">in {category.label}</span>
                </span>
              ) : (
                category.label
              )}
            </Autocomplete.Item>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Autocomplete.Root>
  );
};

export default SearchCategories;
