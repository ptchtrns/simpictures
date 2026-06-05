import 'server-only';

import { getSessionUser } from '@/services/auth/getSessionUser';
import {
  getPictureList,
  PicturesFilter,
  SortBy,
} from '@/repositories/pictures/getPictureList';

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
) {
  const user = await getSessionUser();
  return getPictureList(
    filter,
    cursor,
    inverted,
    sortBy,
    user?.id ?? null,
    user?.status === 'moderator',
  );
}
