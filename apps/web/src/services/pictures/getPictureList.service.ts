import 'server-only';

import {
  getPictureList,
  PicturesFilter,
  SortBy,
} from '@/repositories/pictures/getPictureList';
import type SessionUser from '@/types/SessionUser';

export { allowedSorts } from '@/repositories/pictures/getPictureList';
export type {
  PicturesFilter,
  PictureStatus,
  SortBy,
} from '@/repositories/pictures/getPictureList';

export async function fetchPictureList(
  filter: PicturesFilter,
  cursor: number | null,
  inverted: boolean,
  sortBy: SortBy,
  user: SessionUser | null,
) {
  return getPictureList(
    filter,
    cursor,
    inverted,
    sortBy,
    user?.id ?? null,
    user?.status === 'moderator',
  );
}
