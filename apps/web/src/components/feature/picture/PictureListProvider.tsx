'use client';

import { pgFullPicture } from '@/types/data/pgPicture';
import { useQueryClient, useInfiniteQuery } from '@tanstack/react-query';
import {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { PicturesFilter } from '@/db/queries/pictures';
import {
  usePictureDetails,
  type PictureListItem,
  type PictureEntry,
  type PictureById,
} from './usePictureDetails';

export type { PictureListItem, PictureEntry, PictureById };

export type ListStyle = 'list' | 'masonry' | 'highlightVote';

type PictureListContextType = {
  pictureListItems: PictureListItem[];
  pictureById: PictureById;
  orderedPictures: pgFullPicture[];
  fetchNextPage: () => void;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  resetList: () => void;
  updateLikes: (id: number, isLiked: boolean) => void;
  cancelPicture: (key: number | string) => void;
  markWatermarked: (key: number | string) => void;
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
};

type PictureListResponse = {
  data: PictureListItem[];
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
    if (typeof window === 'undefined') return 'masonry';
    const stored = window.localStorage.getItem('pictureListStyle');
    return stored === 'list' || stored === 'masonry' ? stored : 'masonry';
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

  const rawPictureListItems = data?.pages.flatMap((page) => page.data) ?? [];

  // Full-detail side-fetch + prev/next graph.
  const {
    pictureById,
    orderedPictures,
    reset: resetDetails,
    updateLikes,
    cancelPicture,
    markWatermarked,
    updateHighlightVote,
    updateHighlightDecision,
  } = usePictureDetails(rawPictureListItems);

  const pictureListItems = rawPictureListItems.map((item) => {
    const key = item.isPublished ? item.id : item.previewUuid;
    return pictureById[key]?.data.isCancelled
      ? { ...item, isCancelled: true }
      : item;
  });

  // Reset everything — details cache, ordered list, and the query cache.
  const resetList = () => {
    resetDetails();
    queryClient.resetQueries({ queryKey: ['pictures'] });
  };

  // When the filter changes, clear stale detail state so we don't mix results.
  useEffect(() => {
    resetDetails();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  return (
    <PictureListContext.Provider
      value={{
        pictureListItems,
        pictureById,
        orderedPictures,
        fetchNextPage,
        hasNextPage: !!hasNextPage,
        isFetchingNextPage,
        resetList,
        updateLikes,
        cancelPicture,
        markWatermarked,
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
      }}
    >
      {children}
    </PictureListContext.Provider>
  );
};
