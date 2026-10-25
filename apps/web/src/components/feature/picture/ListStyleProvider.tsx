'use client';

import {
  LIST_STYLE_COOKIE,
  type PreferredListStyle,
} from '@/lib/utils/listStyle';
import {
  createContext,
  ReactNode,
  use,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';

type ListStyleContextType = {
  listStylePromise: Promise<PreferredListStyle>;
  pickedListStyle: PreferredListStyle | null;
  setListStyle: (style: PreferredListStyle) => void;
};

const ListStyleContext = createContext<ListStyleContextType | null>(null);

/** Suspends until the cookie value is known, wrap callers in Suspense. */
export const useListStyle = () => {
  const ctx = useContext(ListStyleContext);
  if (!ctx)
    throw new Error('useListStyle must be used inside ListStyleProvider');
  const { listStylePromise, pickedListStyle, setListStyle } = ctx;
  const storedListStyle = use(listStylePromise);
  return [pickedListStyle ?? storedListStyle, setListStyle] as const;
};

export const ListStyleProvider = ({
  children,
  listStylePromise,
}: {
  children: ReactNode;
  listStylePromise: Promise<PreferredListStyle>;
}) => {
  const [pickedListStyle, setPickedListStyle] =
    useState<PreferredListStyle | null>(null);

  const setListStyle = useCallback((style: PreferredListStyle) => {
    setPickedListStyle(style);
    document.cookie = `${LIST_STYLE_COOKIE}=${style}; path=/; max-age=31536000; samesite=lax`;
  }, []);

  const value = useMemo(
    () => ({
      listStylePromise,
      pickedListStyle,
      setListStyle,
    }),
    [listStylePromise, pickedListStyle, setListStyle],
  );

  return (
    <ListStyleContext.Provider value={value}>
      {children}
    </ListStyleContext.Provider>
  );
};
