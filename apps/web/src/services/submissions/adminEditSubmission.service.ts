import 'server-only';

import auditLogger from '@/services/auditLogger.service';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import { ok, err } from '@/lib/utils/result';
import { sessionUserIsAdmin } from '@/lib/utils/authPredicates';
import { saveScreeningMetadata } from '@/services/submissions/saveScreeningMetadata';
import type { ScreeningMetadataPayload } from '@/schemas/pictureScreener.schema';
import type { SessionUserRow } from '@/db/queries/sessions';
import { selectPictureById } from '@/db/queries/pictures';
import { selectMember } from '@/db/queries/users';

/*
 * An admin's metadata edit outside the screening flow, on a picture in any
 * state past the draft. It is no screening, so it stays out of
 * picture_screenings and the screener statistics, the audit log records it.
 */
export default async function adminEditSubmission(
  payload: ScreeningMetadataPayload,
  user: SessionUserRow,
) {
  if (!sessionUserIsAdmin(user)) return err({ reason: 'AdminOnly' as const });

  const { picture } = payload;

  const pictureObject = await selectPictureById(picture);
  if (!pictureObject) return err({ reason: 'PictureNotFound' as const });
  const { status } = pictureObject;
  if (status !== 'queued' && status !== 'accepted' && status !== 'rejected')
    return err({ reason: 'NotEditable' as const });

  const authorObject = await selectMember({ id: pictureObject.userId });

  await saveScreeningMetadata(payload);

  // Resolving custom fields can move a queued picture to another queue
  if (status === 'queued')
    await sendDiscordMessage({ type: 'queue_update', pictureId: picture });

  await auditLogger({
    action: 'picture.edit',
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
