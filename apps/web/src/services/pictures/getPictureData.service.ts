import 'server-only';

import { cache } from 'react';
import type SessionUser from '@/types/SessionUser';
import { selectFullPictureData } from '@/db/queries/pictures';

export const fetchFullPictureData = cache(async function fetchFullPictureData(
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
});
