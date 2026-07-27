'use client';

import { Tab, Tabs } from '@/components/common/Tabs';
import SearchBar from '@/components/layout/SearchBar';
import { usePathname, useSearchParams } from 'next/navigation';
import { ReactNode, Suspense, useEffect, useRef, useState } from 'react';

const FindLayout = ({ children }: { children: ReactNode }) => {
  const pathname = usePathname();
  const searchParams = useSearchParams();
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
      <div className="md:hidden flex flex-col gap-4">
        <Suspense>
          <SearchBar
            onTop={false}
            inputValue={inputValue}
            setInputValue={setInputValue}
            ref={searchBarRef}
          />
        </Suspense>
      </div>
      <div className="flex flex-col gap-4">
        <Tabs className="h-8.5">
          <Tab
            href={`/find/members?${searchParams.toString()}`}
            active={pathname.startsWith('/find/members')}
          >
            Members
          </Tab>
        </Tabs>
        {children}
      </div>
    </>
  );
};

export default FindLayout;
