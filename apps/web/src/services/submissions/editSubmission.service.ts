import 'server-only';

import auditLogger from '@/services/auditLogger.service';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import { getConfig } from '@/lib/config';
import { ok, err } from '@/lib/utils/result';
import { checkQueueAccess } from '@/services/submissions/screeningAccess';
import { saveScreeningMetadata } from '@/services/submissions/saveScreeningMetadata';
import type { ScreeningMetadataPayload } from '@/schemas/pictureScreener.schema';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  selectPictureById,
  updatePictureSkipped,
  insertPictureScreening,
} from '@/db/queries/pictures';
import { selectMember } from '@/db/queries/users';

export default async function editSubmission(
  payload: ScreeningMetadataPayload,
  user: SessionUserRow,
) {
  const [configError] = getConfig();
  if (configError) return err({ reason: 'Config' as const });

  const { picture, screenerNotes } = payload;

  const pictureObject = await selectPictureById(picture);
  if (!pictureObject) return err({ reason: 'PictureNotFound' as const });
  const [accessError, queue] = await checkQueueAccess(picture, user);
  if (accessError) return err(accessError);
  // Save only exists to resolve uploader-typed aircraft/airline/addon text —
  // normal and escalated screening go through accept/reject/escalate/skip.
  if (!queue.hasCustomFields)
    return err({ reason: 'NotCustomFieldQueue' as const });

  const authorObject = await selectMember({ id: pictureObject.userId });

  await saveScreeningMetadata(payload);

  await insertPictureScreening(
    picture,
    user.id,
    'edit',
    null,
    screenerNotes ?? '',
    false,
  );

  await updatePictureSkipped(picture);

  // Resolving the custom fields moves the picture out of the custom-field
  // queue, so the queue embed needs to catch up.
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
