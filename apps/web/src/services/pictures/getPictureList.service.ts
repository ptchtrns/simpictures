import 'server-only';

import { sessionUserIsStaff } from '@/lib/utils/authPredicates';
import type SessionUser from '@/types/SessionUser';
import {
  PicturesFilter,
  selectPictureList,
  SortBy,
} from '@/db/queries/pictures';

export { allowedSorts } from '@/db/queries/pictures';
export type {
  PictureStatus,
  PicturesFilter,
  SortBy,
} from '@/db/queries/pictures';

export async function fetchPictureList(
  filter: PicturesFilter,
  cursor: number | null,
  inverted: boolean,
  sortBy: SortBy,
  user: SessionUser | null,
) {
  return selectPictureList(
    filter,
    cursor,
    inverted,
    sortBy,
    user?.id ?? null,
    sessionUserIsStaff(user),
  );
}
