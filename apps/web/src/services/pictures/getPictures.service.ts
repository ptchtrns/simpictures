import 'server-only';

import { sessionUserIsStaff } from '@/lib/utils/authPredicates';
import type { SessionUserRow } from '@/db/queries/sessions';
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
  sortBy?: SortBy;
  user?: SessionUserRow | null;
};

export async function fetchPictures({
  user = null,
  ...params
}: FetchPicturesParams) {
  return selectPictures({
    ...params,
    userId: user?.id ?? null,
    isModerator: sessionUserIsStaff(user),
  });
}
