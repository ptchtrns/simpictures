import { useSearchParams } from 'next/navigation';
import { Suspense, useContext, useEffect, useRef, useState } from 'react';
import SearchBar from '@/components/layout/SearchBar';
import Link from 'next/link';
import ListUsers from '../search/ListUsers';
import ListAirlines from '../search/ListAirlines';
import ListAddons from '../search/ListAddons';
import ListDevelopers from '../search/ListDevelopers';
import { AuthContext } from '@/components/layout/AuthWrapper';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';

const Find = () => {
  const searchParams = useSearchParams();
  const q = searchParams.get('q') || '';
  const { user } = useContext(AuthContext);
  const [inputValue, setInputValue] = useState<string>(
    (searchParams.get('q') as string) || '',
  );
  const searchBarRef = useRef<null | HTMLInputElement>(null);
  const [isSmallScreen, setIsSmallScreen] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 768px');
    const updateScreenSize = () => setIsSmallScreen(mediaQuery.matches);

    updateScreenSize(); // Set initial state
    mediaQuery.addEventListener('change', updateScreenSize);
  }, []);

  useEffect(() => {
    if (isSmallScreen && searchBarRef.current) {
      searchBarRef.current.focus();
    }
  }, [isSmallScreen]);

  return (
    <>
      <div className="md:hidden">
        <Suspense>
          <SearchBar
            onTop={false}
            inputValue={inputValue}
            setInputValue={setInputValue}
            ref={searchBarRef}
          />
        </Suspense>
      </div>
      <h1 className="sr-only">Find</h1>
      <Link
        href={`/find/members?q=${q}`}
        className="flex items-center my-3 py-3"
      >
        <h2 className="grow">Members</h2>
        <span className="text-sp-gray-500 dark:text-sp-gray-400">See more</span>
      </Link>
      <ListUsers q={q} limit={4} />
      {sessionUserIsDatabaseManager(user) && q && (
        <>
          <Link
            href={`/find/addons?${new URLSearchParams({ q })}`}
            className="flex items-center mt-6 mb-3 py-3"
          >
            <h2 className="grow">Addons</h2>
            <span className="text-sp-gray-500 dark:text-sp-gray-400">
              See more
            </span>
          </Link>
          <ListAddons q={q} limit={6} />
          <Link
            href={`/find/developers?${new URLSearchParams({ q })}`}
            className="flex items-center mt-6 mb-3 py-3"
          >
            <h2 className="grow">Developers</h2>
            <span className="text-sp-gray-500 dark:text-sp-gray-400">
              See more
            </span>
          </Link>
          <ListDevelopers q={q} limit={6} />
          <Link
            href={`/find/airlines?${new URLSearchParams({ q })}`}
            className="flex items-center mt-6 mb-3 py-3"
          >
            <h2 className="grow">Airlines</h2>
            <span className="text-sp-gray-500 dark:text-sp-gray-400">
              See more
            </span>
          </Link>
          <ListAirlines q={q} limit={6} />
        </>
      )}
    </>
  );
};

export default Find;
