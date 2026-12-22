'use client';

import { faMagnifyingGlass } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import {
  Dispatch,
  forwardRef,
  Ref,
  SetStateAction,
  useCallback,
  useContext,
} from 'react';
import {
  findCategoriesOf,
  findHref,
} from '@/components/feature/find/findCategories';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import { AuthContext } from './AuthWrapper';
import SearchCategories from './SearchCategories';

const SearchBar = forwardRef(
  (
    {
      showCategories = false,
      inputValue,
      setInputValue,
    }: {
      // Lists the categories to search in, for users with more than one
      showCategories?: boolean;
      inputValue: string;
      setInputValue: Dispatch<SetStateAction<string>>;
    },
    ref: Ref<HTMLInputElement> | undefined,
  ) => {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const { user } = useContext(AuthContext);
    const categories = findCategoriesOf(sessionUserIsDatabaseManager(user));

    const createQueryString = useCallback(
      (name: string, value: string) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set(name, value); // Set or update the 'q' parameter

        return `?${params.toString()}`; // Return with '?' for correct URL
      },
      [searchParams],
    );

    const find = (newValue: string) => {
      setInputValue(newValue);

      if (!pathname.startsWith('/find') && newValue !== '') {
        router.push(findHref('/find/members', newValue));
      } else if (newValue !== '') {
        // Handle case where there are other parameters in the URL
        router.push(pathname + createQueryString('q', newValue));
      }
    };

    const input = (
      <input
        className="px-3 py-1.75 dark:text-sp-gray-200 w-full rounded-xl bg-white dark:bg-sp-gray-700 outline-hidden border border-sp-gray-200 dark:border-sp-gray-600 focus:border-sp-gray-300 dark:focus:border-sp-gray-400"
        type="text"
        aria-label="Search"
        placeholder="Start search here..."
        maxLength={100}
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        ref={ref}
      />
    );

    return (
      <>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            find(inputValue);
          }}
        >
          <div className="block relative">
            {showCategories && categories.length > 1 ? (
              <SearchCategories
                categories={categories}
                inputValue={inputValue}
                onPick={({ href }) => router.push(findHref(href, inputValue))}
              >
                {input}
              </SearchCategories>
            ) : (
              input
            )}
            <button
              type="submit"
              aria-label="Search"
              className="absolute block right-3 top-1/2 -translate-y-1/2 hover:cursor-pointer p-2 text-xs"
            >
              <FontAwesomeIcon
                aria-hidden="true"
                icon={faMagnifyingGlass}
                color="#5E5E5E"
              />
            </button>
          </div>
        </form>
      </>
    );
  },
);

SearchBar.displayName = 'SearchBar';

export default SearchBar;
