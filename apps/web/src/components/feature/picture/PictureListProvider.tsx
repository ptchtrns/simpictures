'use client';

import type { PictureRow } from '@/db/queries/pictures';
import { useQueryClient, useInfiniteQuery } from '@tanstack/react-query';
import {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { PicturesFilter } from '@/db/queries/pictures';
import {
  usePictureDetails,
  type PictureEntry,
  type PictureById,
  type PictureEntryData,
} from './usePictureDetails';

export type { PictureEntry, PictureById };

export type ListStyle = 'list' | 'grid' | 'highlightVote';

type PictureListContextType = {
  pictureById: PictureById;
  pictures: PictureEntryData[];
  fetchNextPage: () => void;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  resetList: () => void;
  updateLikes: (id: number, isLiked: boolean) => void;
  removePicture: (key: number | string) => void;
  dequeuePicture: (key: number | string) => void;
  updateHighlightVote: (id: number, vote: 'for' | 'against') => void;
  updateHighlightDecision: (
    id: number,
    decision: 'highlighted' | 'declined',
  ) => void;
  listStyle: ListStyle;
  setListStyle: Dispatch<SetStateAction<ListStyle>>;
  filter: PicturesFilter;
  setFilter: Dispatch<SetStateAction<PicturesFilter>>;
  originUrl: string;
  setOriginUrl: Dispatch<SetStateAction<string>>;
  disableNavigationInModal: boolean;
  setDisableNavigationInModal: Dispatch<SetStateAction<boolean>>;
  seedInitialData: (filter: PicturesFilter, data: PictureListResponse) => void;
};

export type PictureListResponse = {
  data: PictureRow[];
  cursor: string | null;
};

// Context

export const PictureListContext = createContext<PictureListContextType | null>(
  null,
);

export const usePictureList = () => {
  const ctx = useContext(PictureListContext);
  if (!ctx)
    throw new Error('usePictureList must be used inside PictureListProvider');
  return ctx;
};

// API helpers

const fetchPictureList = async ({
  cursor,
  filter,
}: {
  cursor?: string;
  filter: PicturesFilter;
}): Promise<PictureListResponse> => {
  const params = new URLSearchParams({ sort_by: 'createdAt' });
  if (cursor) params.set('cursor', cursor);
  if (filter.status) params.set('status', filter.status);
  if (filter.userId !== undefined) params.set('user_id', String(filter.userId));
  return fetch(`/api/v1/pictures?${params}`).then((r) =>
    r.json(),
  ) as Promise<PictureListResponse>;
};

// Provider

export const PictureListProvider = ({ children }: { children: ReactNode }) => {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<PicturesFilter>({});
  const [originUrl, setOriginUrl] = useState<string>('');
  const [disableNavigationInModal, setDisableNavigationInModal] =
    useState<boolean>(false);
  const [listStyle, setListStyle] = useState<ListStyle>(() => {
    if (typeof window === 'undefined') return 'grid';
    const stored = window.localStorage.getItem('pictureListStyle');
    return stored === 'list' || stored === 'grid' ? stored : 'grid';
  });

  // Persist list-style preference in the local storage.
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    localStorage.setItem('pictureListStyle', listStyle);
  }, [listStyle]);

  // Paginated preview list.
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ['pictures', filter],
      queryFn: ({ pageParam }: { pageParam?: string }) =>
        fetchPictureList({ cursor: pageParam, filter }),
      initialPageParam: undefined,
      getNextPageParam: (lastPage) => lastPage.cursor ?? undefined,
    });

  const fetchedPictures = useMemo(
    () => data?.pages.flatMap((page) => page.data) ?? [],
    [data],
  );

  // Local mutations + prev/next graph.
  const {
    pictureById,
    orderedPictures: pictures,
    reset: resetDetails,
    updateLikes,
    removePicture,
    dequeuePicture,
    updateHighlightVote,
    updateHighlightDecision,
  } = usePictureDetails(fetchedPictures);

  // Seed the query cache with server-fetched data so the first page doesn't refetch on mount.
  const seedInitialData = useCallback(
    (filter: PicturesFilter, initialData: PictureListResponse) => {
      queryClient.setQueryData(['pictures', filter], {
        pages: [initialData],
        pageParams: [undefined],
      });
    },
    [queryClient],
  );

  // Reset everything — local mutations and the query cache.
  const resetList = useCallback(() => {
    resetDetails();
    queryClient.resetQueries({ queryKey: ['pictures'] });
  }, [resetDetails, queryClient]);

  // When the filter changes, clear stale detail state so we don't mix results.
  useEffect(() => {
    resetDetails();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const value = useMemo(
    () => ({
      pictureById,
      pictures,
      fetchNextPage,
      hasNextPage: !!hasNextPage,
      isFetchingNextPage,
      resetList,
      updateLikes,
      removePicture,
      dequeuePicture,
      updateHighlightVote,
      updateHighlightDecision,
      listStyle,
      setListStyle,
      filter,
      setFilter,
      originUrl,
      setOriginUrl,
      disableNavigationInModal,
      setDisableNavigationInModal,
      seedInitialData,
    }),
    [
      pictureById,
      pictures,
      fetchNextPage,
      hasNextPage,
      isFetchingNextPage,
      resetList,
      updateLikes,
      removePicture,
      dequeuePicture,
      updateHighlightVote,
      updateHighlightDecision,
      listStyle,
      setListStyle,
      filter,
      setFilter,
      originUrl,
      setOriginUrl,
      disableNavigationInModal,
      setDisableNavigationInModal,
      seedInitialData,
    ],
  );

  return (
    <PictureListContext.Provider value={value}>
      {children}
    </PictureListContext.Provider>
  );
};
