import 'server-only';

import type SessionUser from '@/types/SessionUser';
import { selectFullPictureData } from '@/db/queries/pictures';

export async function fetchFullPictureData(
  id: number[] = [],
  uuids: string[] = [],
  user: SessionUser | null = null,
) {
  return selectFullPictureData(
    id,
    uuids,
    user?.id ?? null,
    user?.status === 'moderator',
  );
}
