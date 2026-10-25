'use client';

import type { PicturesFilter } from '@/db/queries/pictures';
import {
  LIST_STYLE_COOKIE,
  type PreferredListStyle,
} from '@/lib/utils/listStyle';
import { usePathname } from 'next/navigation';
import {
  createContext,
  ReactNode,
  Suspense,
  use,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

export type ActiveList = {
  filter: PicturesFilter;
  /** Page the list was opened from, the modal only navigates it from there. */
  originUrl: string;
};

type PictureListContextType = {
  listStylePromise: Promise<PreferredListStyle>;
  pickedListStyle: PreferredListStyle | null;
  setListStyle: (style: PreferredListStyle) => void;
  originUrl: string | null;
  activeList: ActiveList | null;
  activateList: (filter: PicturesFilter) => void;
};

const PictureListContext = createContext<PictureListContextType | null>(null);

export const usePictureList = () => {
  const ctx = useContext(PictureListContext);
  if (!ctx)
    throw new Error('usePictureList must be used inside PictureListProvider');
  return ctx;
};

/** Suspends until the cookie value is known, wrap callers in Suspense. */
export const useListStyle = () => {
  const { listStylePromise, pickedListStyle, setListStyle } = usePictureList();
  const storedListStyle = use(listStylePromise);
  return [pickedListStyle ?? storedListStyle, setListStyle] as const;
};

const isPictureRoute = (pathname: string) => pathname.startsWith('/picture/');

// Remembers the last page that is not a picture, which is the page under the
// modal. Kept in its own Suspense since usePathname can suspend on prerender.
const OriginTracker = ({ onChange }: { onChange: (url: string) => void }) => {
  const pathname = usePathname();
  useEffect(() => {
    if (!isPictureRoute(pathname)) onChange(pathname);
  }, [pathname, onChange]);
  return null;
};

export const PictureListProvider = ({
  children,
  listStylePromise,
}: {
  children: ReactNode;
  listStylePromise: Promise<PreferredListStyle>;
}) => {
  const [pickedListStyle, setPickedListStyle] =
    useState<PreferredListStyle | null>(null);
  const [originUrl, setOriginUrl] = useState<string | null>(null);
  const [activeList, setActiveList] = useState<ActiveList | null>(null);

  const setListStyle = useCallback((style: PreferredListStyle) => {
    setPickedListStyle(style);
    document.cookie = `${LIST_STYLE_COOKIE}=${style}; path=/; max-age=31536000; samesite=lax`;
  }, []);

  const activateList = useCallback(
    (filter: PicturesFilter) => {
      if (originUrl !== null) setActiveList({ filter, originUrl });
    },
    [originUrl],
  );

  const value = useMemo(
    () => ({
      listStylePromise,
      pickedListStyle,
      setListStyle,
      originUrl,
      activeList,
      activateList,
    }),
    [
      listStylePromise,
      pickedListStyle,
      setListStyle,
      originUrl,
      activeList,
      activateList,
    ],
  );

  return (
    <PictureListContext.Provider value={value}>
      <Suspense fallback={null}>
        <OriginTracker onChange={setOriginUrl} />
      </Suspense>
      {children}
    </PictureListContext.Provider>
  );
};
