'use client';

import { Tab, Tabs } from '@/components/common/Tabs';
import SearchBar from '@/components/layout/SearchBar';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  ReactNode,
  Suspense,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { AuthContext } from '@/components/layout/AuthWrapper';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';

// Database managers only for now
const databaseTabs = [
  { path: 'addons', label: 'Addons' },
  { path: 'airlines', label: 'Airlines' },
  { path: 'developers', label: 'Developers' },
  { path: 'airports', label: 'Airports' },
  { path: 'aircraft-types', label: 'Aircraft types' },
  { path: 'airframes', label: 'Airframes' },
  { path: 'flightsims', label: 'Flight simulators' },
  { path: 'countries', label: 'Countries' },
];

const FindLayout = ({ children }: { children: ReactNode }) => {
  const pathname = usePathname();
  const searchParams = useSearchParams();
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
      <div className="md:hidden mb-4">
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
      <div className="flex flex-col gap-4">
        <Tabs className="h-8.5">
          <Tab
            href={`/find/members?${searchParams.toString()}`}
            active={pathname.startsWith('/find/members')}
          >
            Members
          </Tab>
          {sessionUserIsDatabaseManager(user) &&
            databaseTabs.map(({ path, label }) => (
              <Tab
                key={path}
                href={`/find/${path}?${searchParams.toString()}`}
                active={pathname.startsWith(`/find/${path}`)}
              >
                {label}
              </Tab>
            ))}
        </Tabs>
        {children}
      </div>
    </>
  );
};

export default FindLayout;
