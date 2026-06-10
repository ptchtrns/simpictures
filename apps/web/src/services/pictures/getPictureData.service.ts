import 'server-only';

import { getFullPictureData } from '@/repositories/pictures/getPictureData';
import type SessionUser from '@/types/SessionUser';

export async function fetchFullPictureData(
  id: number[] = [],
  uuids: string[] = [],
  user: SessionUser | null = null,
) {
  return getFullPictureData(
    id,
    uuids,
    user?.id ?? null,
    user?.status === 'moderator',
  );
}
