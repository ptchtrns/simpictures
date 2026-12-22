'use client';

import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';

import SearchBar from '@/components/layout/SearchBar';

/* Search bar for small screens, where the header has none. */
const FindSearchBar = () => {
  const searchParams = useSearchParams();
  const [inputValue, setInputValue] = useState(searchParams.get('q') ?? '');
  const searchBarRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 768px)');
    const focusOnSmallScreen = () => {
      if (mediaQuery.matches) searchBarRef.current?.focus();
    };

    focusOnSmallScreen();
    mediaQuery.addEventListener('change', focusOnSmallScreen);
    return () => mediaQuery.removeEventListener('change', focusOnSmallScreen);
  }, []);

  return (
    <SearchBar
      inputValue={inputValue}
      setInputValue={setInputValue}
      ref={searchBarRef}
    />
  );
};

export default FindSearchBar;
