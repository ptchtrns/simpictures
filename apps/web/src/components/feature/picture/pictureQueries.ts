import type { PictureRow } from '@/db/queries/pictures';
import {
  normalizePicturesFilter,
  toPicturesFilterParams,
  type PicturesFilter,
} from '@/schemas/pictureList.schema';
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
  /** Set when the list starts at a later page, see `picturesQueryOptions`. */
  page?: number;
  startCursor?: string;
};

export type PictureListData = InfiniteData<PictureListResponse, unknown>;

/** The fields a picture is addressed by. */
export type PictureAddress = Pick<
  PictureEntryData,
  'id' | 'status' | 'previewUuid'
>;

// Accepted pictures are addressed by ID, the rest only by their preview UUID.
export const pictureKey = (pic: PictureAddress): PictureKey =>
  pic.status === 'accepted' ? pic.id : pic.previewUuid;

export const pictureHref = (pic: PictureAddress) =>
  pic.status === 'accepted'
    ? `/picture/${pic.id}`
    : `/picture/preview/${pic.previewUuid}`;

const STALE_TIME = 60_000;

const feedParams = (filter: PicturesFilter) =>
  toPicturesFilterParams(normalizePicturesFilter(filter));

const fetchPictureList = async ({
  cursor,
  filter,
}: {
  cursor?: string;
  filter: PicturesFilter;
}): Promise<PictureListResponse> => {
  const params = feedParams(filter);
  if (cursor) params.set('cursor', cursor);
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

/**
 * Shared by every observer of a feed, so lists and the modal read one cache
 * entry. Keyed by the normalized filter, so a filter spelling out a default
 * shares the entry of one leaving it out. A list starting at a later page has
 * an entry of its own.
 */
export const picturesQueryOptions = (
  filter: PicturesFilter,
  startCursor?: string,
) =>
  infiniteQueryOptions({
    queryKey: [
      'pictures',
      normalizePicturesFilter(filter),
      ...(startCursor ? [startCursor] : []),
    ],
    queryFn: ({ pageParam }) => fetchPictureList({ cursor: pageParam, filter }),
    initialPageParam: startCursor,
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

/** Pictures right before and after a picture in a feed, null at the ends. */
export type PictureNeighbours = {
  prev: PictureAddress | null;
  next: PictureAddress | null;
};

const toAddress = ({
  id,
  status,
  previewUuid,
}: PictureEntryData): PictureAddress => ({
  id,
  status,
  previewUuid,
});

// The previous picture is the first one after the cursor when the feed is
// read backwards.
const fetchNeighbour = async (
  queryClient: QueryClient,
  filter: PicturesFilter,
  id: number,
  direction: 'prev' | 'next',
) => {
  const params = feedParams(filter);
  params.set('cursor', String(id));
  params.set('limit', '1');
  if (direction === 'prev') params.set('inverted', 'true');
  const { data } = (await fetch(`/api/v1/pictures?${params}`).then((r) =>
    r.json(),
  )) as { data: PictureRow[] };
  const picture = data[0];
  if (!picture) return null;
  // Lets the picture open without another request.
  const key = ['picture', pictureKey(picture)];
  if (queryClient.getQueryData(key) === undefined)
    queryClient.setQueryData(key, picture);
  return toAddress(picture);
};

/** Neighbours from the loaded feed, unless the picture is last before an unloaded page. */
const findNeighboursInList = (
  queryClient: QueryClient,
  filter: PicturesFilter,
  id: number,
) => {
  const query = queryClient
    .getQueryCache()
    .find({ queryKey: picturesQueryOptions(filter).queryKey, exact: true });
  const data = query?.state.data as PictureListData | undefined;
  if (!query || !data) return null;
  const pictures = data.pages.flatMap((page) => page.data);
  const index = pictures.findIndex((pic) => pic.id === id);
  if (index === -1) return null;
  const prev = pictures[index - 1];
  const next = pictures[index + 1];
  if (!next && data.pages.at(-1)?.cursor) return null;
  return {
    neighbours: {
      prev: prev ? toAddress(prev) : null,
      next: next ? toAddress(next) : null,
    },
    updatedAt: query.state.dataUpdatedAt,
  };
};

/** Neighbours of a picture in a feed, seeded from the feed when it is loaded. */
export const pictureNeighboursQueryOptions = (
  queryClient: QueryClient,
  filter: PicturesFilter,
  id: number,
) =>
  queryOptions({
    queryKey: ['pictureNeighbours', normalizePicturesFilter(filter), id],
    queryFn: async (): Promise<PictureNeighbours> => {
      const [prev, next] = await Promise.all([
        fetchNeighbour(queryClient, filter, id, 'prev'),
        fetchNeighbour(queryClient, filter, id, 'next'),
      ]);
      return { prev, next };
    },
    initialData: () =>
      findNeighboursInList(queryClient, filter, id)?.neighbours,
    initialDataUpdatedAt: () =>
      findNeighboursInList(queryClient, filter, id)?.updatedAt,
    staleTime: STALE_TIME,
  });
