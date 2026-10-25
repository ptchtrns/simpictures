import type { PictureRow, PicturesFilter } from '@/db/queries/pictures';
import {
  infiniteQueryOptions,
  queryOptions,
  type InfiniteData,
  type QueryClient,
} from '@tanstack/react-query';

/** A picture row plus UI-only local mutations that never come from the server. */
export type PictureEntryData = PictureRow & { isRemoved?: boolean };

export type PictureKey = number | string;

export type PictureListResponse = {
  data: PictureEntryData[];
  cursor: string | null;
};

export type PictureListData = InfiniteData<PictureListResponse, unknown>;

// Accepted pictures are addressed by ID, the rest only by their preview UUID.
export const pictureKey = (pic: PictureEntryData): PictureKey =>
  pic.status === 'accepted' ? pic.id : pic.previewUuid;

export const pictureHref = (pic: PictureEntryData) =>
  pic.status === 'accepted'
    ? `/picture/${pic.id}`
    : `/picture/preview/${pic.previewUuid}`;

const STALE_TIME = 60_000;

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
  const {
    data,
    cursor: nextCursor,
    more,
  } = (await fetch(`/api/v1/pictures?${params}`).then((r) => r.json())) as {
    data: PictureRow[];
    cursor: number | string | null;
    more: boolean;
  };
  return {
    data,
    cursor: more && nextCursor != null ? String(nextCursor) : null,
  };
};

/** Shared by every observer of a feed, so lists and the modal read one cache entry. */
export const picturesQueryOptions = (filter: PicturesFilter) =>
  infiniteQueryOptions({
    queryKey: ['pictures', filter],
    queryFn: ({ pageParam }) => fetchPictureList({ cursor: pageParam, filter }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.cursor ?? undefined,
    staleTime: STALE_TIME,
  });

export const fetchPicture = async (
  key: PictureKey,
): Promise<PictureEntryData | null> => {
  const params = new URLSearchParams();
  if (typeof key === 'number') params.set('id', String(key));
  else params.set('preview_uuid', key);
  const { data } = (await fetch(`/api/v1/pictures?${params}`).then((r) =>
    r.json(),
  )) as { data: PictureRow[] };
  return data[0] ?? null;
};

/** Looks the picture up in every loaded feed, to open it without a request. */
export const findPictureInLists = (
  queryClient: QueryClient,
  key: PictureKey,
) => {
  for (const query of queryClient
    .getQueryCache()
    .findAll({ queryKey: ['pictures'] })) {
    const data = query.state.data as PictureListData | undefined;
    const picture = data?.pages
      .flatMap((page) => page.data)
      .find((pic) => pictureKey(pic) === key);
    if (picture) return { picture, updatedAt: query.state.dataUpdatedAt };
  }
  return null;
};

/** A single picture, seeded from any loaded feed that already has it. */
export const pictureQueryOptions = (
  queryClient: QueryClient,
  key: PictureKey,
) =>
  queryOptions({
    queryKey: ['picture', key],
    queryFn: () => fetchPicture(key),
    initialData: () => findPictureInLists(queryClient, key)?.picture,
    initialDataUpdatedAt: () => findPictureInLists(queryClient, key)?.updatedAt,
    staleTime: STALE_TIME,
  });
