'use client';

import { faMagnifyingGlass } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { Dispatch, forwardRef, Ref, SetStateAction, useCallback } from 'react';

const SearchBar = forwardRef(
  (
    {
      onTop, // eslint-disable-line @typescript-eslint/no-unused-vars
      inputValue,
      setInputValue,
    }: {
      onTop: boolean;
      inputValue: string;
      setInputValue: Dispatch<SetStateAction<string>>;
    },
    ref: Ref<HTMLInputElement> | undefined,
  ) => {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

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
        router.push(`/find/members?${new URLSearchParams({ q: newValue })}`);
      } else if (newValue !== '') {
        // Handle case where there are other parameters in the URL
        router.push(pathname + createQueryString('q', newValue));
      }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        find(inputValue);
      }
    };

    return (
      <>
        <div>
          <div className="block relative">
            <input
              className={`px-3 py-1.75 dark:text-sp-gray-200 w-full rounded-xl bg-white dark:bg-sp-gray-700 outline-hidden border border-sp-gray-200 dark:border-sp-gray-600 focus:border-sp-gray-300 dark:focus:border-sp-gray-400`}
              type="text"
              aria-label="Search"
              placeholder="Start search here..."
              maxLength={100}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              ref={ref}
            />
            <button
              aria-label="Search"
              className="absolute block right-3 top-1/2 -translate-y-1/2 hover:cursor-pointer p-2 text-xs"
              onClick={(e: React.MouseEvent) => {
                // Prevent the default behavior that would cause input to lose focus
                e.preventDefault();
                find(inputValue);
              }}
            >
              <FontAwesomeIcon
                aria-hidden="true"
                icon={faMagnifyingGlass}
                color="#5E5E5E"
              />
            </button>
          </div>
        </div>
      </>
    );
  },
);

SearchBar.displayName = 'SearchBar';

export default SearchBar;
