import 'server-only';

import auditLogger from '@/services/auditLogger.service';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import { ok, err } from '@/lib/utils/result';
import { sessionUserIsScreener } from '@/lib/utils/authPredicates';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  selectPictureForQueueRemoval,
  updatePictureRemovedFromQueue,
  deletePictureScreeningsByPictureId,
} from '@/db/queries/pictures';

export default async function removeSubmissionFromQueue(
  id: string,
  user: SessionUserRow,
) {
  const picture = await selectPictureForQueueRemoval(Number(id));

  if (!picture) return err({ reason: 'PictureNotFound' as const });

  if (picture.userId !== user.id && !sessionUserIsScreener(user)) {
    return err({ reason: 'Forbidden' as const });
  }

  if (picture.status !== 'queued') {
    return err({ reason: 'NotQueued' as const });
  }

  // Anything past a skip means a screener has already made a real call on
  // this submission — that history belongs to a full removal, not a
  // dequeue-and-resubmit.
  if (picture.hasActiveScreening) {
    return err({ reason: 'HasActiveScreening' as const });
  }

  if (picture.discordQueueMessageId) {
    await sendDiscordMessage({
      type: 'queue_delete',
      discordQueueMessageId: picture.discordQueueMessageId,
      pictureId: Number(id),
    });
  }

  await deletePictureScreeningsByPictureId(Number(id));
  await updatePictureRemovedFromQueue(Number(id));

  await auditLogger({
    action: 'picture.dequeue',
    targetType: 'picture',
    targetId: Number(id),
    actorId: user.id,
    metadata: {
      authorId: picture.userId,
      authorUsername: picture.authorUsername ?? undefined,
    },
  });

  return ok(undefined);
}
