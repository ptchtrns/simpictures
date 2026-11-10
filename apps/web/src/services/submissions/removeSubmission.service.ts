import 'server-only';

import auditLogger from '@/services/auditLogger.service';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import { s3Delete } from '../s3.service';
import { getConfig } from '@/lib/config';
import { ok, err } from '@/lib/utils/result';
import { sessionUserIsStaff } from '@/lib/utils/authPredicates';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  selectPictureWithAuthor,
  deletePictureById,
} from '@/db/queries/pictures';

export default async function removePicture(id: string, user: SessionUserRow) {
  const picture = await selectPictureWithAuthor(Number(id));

  if (!picture) return err({ reason: 'PictureNotFound' as const });

  // Admins delete accepted pictures when resolving deletion requests
  if (picture.userId !== user.id && !sessionUserIsStaff(user)) {
    return err({ reason: 'Forbidden' as const });
  }

  if (picture.discordQueueMessageId) {
    await sendDiscordMessage({
      type: 'queue_delete',
      discordQueueMessageId: picture.discordQueueMessageId,
      pictureId: Number(id),
    });
  }

  await deletePictureById(Number(id));

  const [configError] = getConfig();
  if (configError) return err({ reason: 'Config' as const });

  await s3Delete('simpictures-processed', `pictures/v2/${picture.image}.jpg`);
  await s3Delete('simpictures-cdn', `pictures/v2/${picture.image}/full.jpg`);
  await s3Delete('simpictures-cdn', `pictures/v2/${picture.image}/small.webp`);

  await auditLogger({
    action: 'picture.remove',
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
