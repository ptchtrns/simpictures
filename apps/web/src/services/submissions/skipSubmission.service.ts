import 'server-only';

import auditLogger from '@/services/auditLogger.service';
import { getConfig } from '@/lib/config';
import { ok, err } from '@/lib/utils/result';
import { sessionUserIsAdmin } from '@/lib/utils/authPredicates';
import type { SkipSubmissionPayload } from '@/schemas/pictureScreener.schema';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  selectPictureById,
  updatePictureSkipped,
  insertPictureScreening,
  selectIsEscalated,
  selectHasUnresolvedCustomFields,
} from '@/db/queries/pictures';
import { selectMember } from '@/db/queries/users';

export default async function skipSubmission(
  payload: SkipSubmissionPayload,
  user: SessionUserRow,
) {
  const [configError] = getConfig();
  if (configError) return err({ reason: 'Config' as const });

  const { picture, screenerNotes } = payload;

  const pictureObject = await selectPictureById(picture);
  if (!pictureObject) return err({ reason: 'PictureNotFound' as const });
  if (
    pictureObject.status === 'rejected' ||
    pictureObject.status === 'accepted'
  )
    return err({ reason: 'DecisionAlreadyTaken' as const });
  // A screener can reach an escalated picture by id without going through the
  // admin-only pull, so the route guard alone is not enough.
  if ((await selectIsEscalated(picture)) && !sessionUserIsAdmin(user))
    return err({ reason: 'EscalatedAdminOnly' as const });
  // Uploader-typed aircraft/airline/addons must be resolved (Save) via the
  // custom-fields queue before a decision can be taken.
  if (await selectHasUnresolvedCustomFields(picture))
    return err({ reason: 'CustomFieldsUnresolved' as const });

  const authorObject = await selectMember({ id: pictureObject.userId });

  await insertPictureScreening(
    picture,
    user.id,
    'skip',
    null,
    screenerNotes ?? '',
    false,
  );

  await updatePictureSkipped(picture);

  await auditLogger({
    action: 'picture.skip',
    targetType: 'picture',
    targetId: picture,
    actorId: user.id,
    metadata: {
      authorId: pictureObject.userId,
      authorUsername: authorObject?.username,
      previewUuid: pictureObject.previewUuid,
    },
  });

  return ok(undefined);
}
