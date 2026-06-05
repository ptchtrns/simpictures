import 'server-only';

import { getSessionUser } from '@/services/auth/getSessionUser';
import { getFullPictureData } from '@/repositories/pictures/getPictureData';

export async function fetchFullPictureData(
  id: number[] = [],
  uuids: string[] = [],
) {
  const user = await getSessionUser();
  return getFullPictureData(
    id,
    uuids,
    user?.id ?? null,
    user?.status === 'moderator',
  );
}
