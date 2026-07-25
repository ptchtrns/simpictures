import 'server-only';

import { sessionUserIsStaff } from '@/lib/utils/authPredicates';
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
    sessionUserIsStaff(user),
  );
}
