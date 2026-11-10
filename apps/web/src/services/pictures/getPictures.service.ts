import 'server-only';

import { cache } from 'react';
import {
  sessionUserCanScreen,
  sessionUserIsAdmin,
  sessionUserIsSeniorScreener,
  sessionUserIsStaff,
} from '@/lib/utils/authPredicates';
import type { SessionUserRow } from '@/db/queries/sessions';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { PicturesFilter, selectPictures, SortBy } from '@/db/queries/pictures';

export { allowedSorts, PICTURE_PAGE_SIZE } from '@/db/queries/pictures';
export type {
  PictureStatus,
  PicturesFilter,
  SortBy,
} from '@/db/queries/pictures';

type FetchPicturesParams = {
  /** Lookup mode: full data for these picture ids / preview uuids. */
  ids?: number[];
  uuids?: string[];
  /** List mode: a page of the feed. Passing a filter selects this mode. */
  filter?: PicturesFilter;
  cursor?: number | null;
  inverted?: boolean;
  limit?: number;
  sortBy?: SortBy;
  user?: SessionUserRow | null;
  /**
   * Every screening for an admin, for the admin edit page where decisions
   * are forced. Elsewhere an admin who screens screens blind like the rest.
   */
  allScreenings?: boolean;
};

export async function fetchPictures({
  user = null,
  allScreenings = false,
  ...params
}: FetchPicturesParams) {
  return selectPictures({
    ...params,
    userId: user?.id ?? null,
    // Screening any queue means seeing queued submissions and their history.
    isModerator: sessionUserIsStaff(user) || sessionUserCanScreen(user),
    seesAllScreenings:
      sessionUserIsSeniorScreener(user) ||
      (allScreenings && sessionUserIsAdmin(user)),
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

/** First page of a feed, in the same shape as the list API response. */
export async function fetchPictureListPage(filter: PicturesFilter) {
  const user = await getSessionUser();
  const { rows, nextCursor, hasMore } = await fetchPictures({ filter, user });
  return {
    data: rows,
    cursor: hasMore && nextCursor != null ? String(nextCursor) : null,
  };
}
