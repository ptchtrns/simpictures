import 'server-only';

import type { SessionUserRow } from '@/db/queries/sessions';
import { selectUserUploadLimit } from '@/db/queries/users';

export default async function uploadLimit(
  user: SessionUserRow | null,
): Promise<{
  current: number;
  limit: number;
  hasAcceptedPicture: boolean;
}> {
  if (!user) return { current: 0, limit: 0, hasAcceptedPicture: false };

  const row = await selectUserUploadLimit(user.id);
  if (!row) return { current: 0, limit: 0, hasAcceptedPicture: false };

  return {
    current: Number(row.current),
    limit: Number(row.limit),
    hasAcceptedPicture: row.hasAcceptedPicture,
  };
}
