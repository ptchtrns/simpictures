import 'server-only';

import auditLogger from '@/services/auditLogger.service';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import { getConfig } from '@/lib/config';
import { ok, err } from '@/lib/utils/result';
import {
  checkQueueAccess,
  checkVoteAccess,
} from '@/services/submissions/screeningAccess';
import { saveScreeningMetadata } from '@/services/submissions/saveScreeningMetadata';
import type { ScreeningMetadataPayload } from '@/schemas/pictureScreener.schema';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  selectPictureById,
  updatePictureSkipped,
  insertPictureScreening,
  selectPriorVotes,
} from '@/db/queries/pictures';
import { selectMember } from '@/db/queries/users';

export default async function escalateSubmission(
  payload: ScreeningMetadataPayload,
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
  // Already escalated pictures are senior screeners' to act on, and
  // escalating one again would be a no-op anyway.
  const [accessError, queue] = await checkQueueAccess(picture, user);
  if (accessError) return err(accessError);
  // Uploader-typed aircraft/airline/addons must be resolved (Save) via the
  // custom-fields queue before a decision can be taken.
  if (queue.hasCustomFields)
    return err({ reason: 'CustomFieldsUnresolved' as const });

  const priorVotes = await selectPriorVotes(picture);
  const [voteError] = checkVoteAccess(pictureObject, priorVotes, user);
  if (voteError) return err(voteError);

  const authorObject = await selectMember({ id: pictureObject.userId });

  await saveScreeningMetadata(payload);

  await insertPictureScreening(
    picture,
    user.id,
    'escalate',
    null,
    screenerNotes ?? '',
    false,
  );

  await updatePictureSkipped(picture);

  await sendDiscordMessage({ type: 'queue_update', pictureId: picture });

  await auditLogger({
    action: 'picture.escalate',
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
