import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import SearchBar from '@/components/layout/SearchBar';
import Link from 'next/link';
import ListUsers from '../search/ListUsers';

const Find = () => {
  const searchParams = useSearchParams();
  const q = searchParams.get('q') || '';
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
    </>
  );
};

export default Find;
