import 'server-only';

import { ok, err } from '@/lib/utils/result';
import { selectPictureHistogram } from '@/db/queries/pictures';
import { sessionUserIsStaff } from '@/lib/utils/authPredicates';
import type { SessionUserRow } from '@/db/queries/sessions';

export async function getPictureHistogram(id: number, user: SessionUserRow) {
  const picture = await selectPictureHistogram(id);
  if (!picture) return err({ reason: 'PictureNotFound' as const });

  // The histogram is read from the full-size original, so it stays with the
  // author and staff, matching who may see that file.
  if (picture.userId !== user.id && !sessionUserIsStaff(user)) {
    return err({ reason: 'Forbidden' as const });
  }

  if (!picture.histogram) return err({ reason: 'NotProcessed' as const });

  return ok({ histogram: picture.histogram });
}
