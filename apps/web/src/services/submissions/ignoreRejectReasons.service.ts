import 'server-only';

import { ok, err } from '@/lib/utils/result';
import auditLogger from '@/services/auditLogger.service';
import { sessionUserIsAdmin } from '@/lib/utils/authPredicates';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  selectIsEscalated,
  selectPictureById,
  updatePictureIgnoreRejectReasons,
} from '@/db/queries/pictures';
import { selectMember } from '@/db/queries/users';

/*
 * Drops the earlier screeners' rejection grounds from what the author will be
 * shown, leaving only the reasons given by whoever finally rejects.
 *
 * Escalations exist because screeners disagreed, and part of resolving one is
 * deciding whether the grounds already on the picture hold at all. Admin-only
 * and escalated-only: outside an escalation both rejections stand on their
 * own, and neither screener may overrule the other's reasoning.
 */
export async function setIgnoreRejectReasons(
  pictureId: number,
  ignore: boolean,
  user: SessionUserRow,
) {
  if (!sessionUserIsAdmin(user)) return err({ reason: 'AdminOnly' as const });

  const picture = await selectPictureById(pictureId);
  if (!picture) return err({ reason: 'PictureNotFound' as const });
  if (picture.status !== 'queued')
    return err({ reason: 'DecisionAlreadyTaken' as const });
  if (!(await selectIsEscalated(pictureId)))
    return err({ reason: 'NotEscalated' as const });

  if (picture.ignoreRejectReasons === ignore) return ok({ ignore });

  await updatePictureIgnoreRejectReasons(pictureId, ignore);

  const author = await selectMember({ id: picture.userId });
  await auditLogger({
    action: 'picture.ignore_reject_reasons',
    targetType: 'picture',
    targetId: pictureId,
    actorId: user.id,
    metadata: {
      authorId: picture.userId,
      authorUsername: author?.username,
      previewUuid: picture.previewUuid,
      ignoreRejectReasons: ignore,
    },
  });

  return ok({ ignore });
}
