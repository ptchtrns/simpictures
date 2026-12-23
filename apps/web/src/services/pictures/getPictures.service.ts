import 'server-only';

import { cache } from 'react';
import {
  sessionUserCanScreen,
  sessionUserIsStaff,
} from '@/lib/utils/authPredicates';
import type { SessionUserRow } from '@/db/queries/sessions';
import { getSessionUser } from '@/services/auth/getSessionUser';
import {
  PICTURE_PAGE_SIZE,
  PicturesFilter,
  selectPageCursor,
  selectPictures,
} from '@/db/queries/pictures';

export { PICTURE_PAGE_SIZE } from '@/db/queries/pictures';
export type { PictureStatus, PicturesFilter } from '@/db/queries/pictures';

type FetchPicturesParams = {
  /** Lookup mode: full data for these picture ids / preview uuids. */
  ids?: number[];
  uuids?: string[];
  /** List mode: a page of the feed. Passing a filter selects this mode. */
  filter?: PicturesFilter;
  cursor?: number | null;
  inverted?: boolean;
  limit?: number;
  user?: SessionUserRow | null;
};

export async function fetchPictures({
  user = null,
  ...params
}: FetchPicturesParams) {
  return selectPictures({
    ...params,
    userId: user?.id ?? null,
    // Screening any queue means seeing queued submissions and their history.
    isModerator: sessionUserIsStaff(user) || sessionUserCanScreen(user),
  });
}

/*
 * A single picture, for the pages that render one.
 *
 * Null covers both "no such picture" and "not this caller's to see" — the
 * visibility rules live in the query, so a picture the caller may not open
 * simply comes back as no row.
 *
 * Both are cached because Next renders generateMetadata and the page in the
 * same request and each needs the picture. Pass the same viewer from both and
 * the pair collapses to a single query.
 */
export const fetchPictureByPreviewUuid = cache(
  async (key: string, user: SessionUserRow | null) => {
    const { rows } = await fetchPictures({ uuids: [key], user });
    return rows[0] ?? null;
  },
);

export const fetchPictureById = cache(
  async (id: number, user: SessionUserRow | null) => {
    const { rows } = await fetchPictures({ ids: [id], user });
    return rows[0] ?? null;
  },
);

/**
 * A page of a feed, in the same shape as the list API response. Pages after
 * the first only exist for published pictures.
 */
export async function fetchPictureListPage(filter: PicturesFilter, page = 1) {
  const isPublished = (filter.status ?? 'published') === 'published';
  const [user, startCursor] = await Promise.all([
    getSessionUser(),
    page > 1 && isPublished ? selectPageCursor(filter, page) : null,
  ]);
  const { rows, nextCursor, hasMore } = await fetchPictures({
    filter,
    cursor: startCursor,
    user,
  });
  return {
    ...(startCursor !== null && { page, startCursor: String(startCursor) }),
    data: rows,
    cursor: hasMore && nextCursor != null ? String(nextCursor) : null,
  };
}

/** Page a list shows, the first one when the requested one does not exist. */
export const existingPage = (page: number, pictureCount: number) =>
  page <= Math.ceil(pictureCount / PICTURE_PAGE_SIZE) ? page : 1;
