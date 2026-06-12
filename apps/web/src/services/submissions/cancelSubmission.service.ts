import 'server-only';

import discordLogger from '@/services/discordLogger.service';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import { s3Delete } from '../s3.service';
import { getConfig } from '@/lib/config';
import { ok, err } from '@/lib/utils/result';
import type SessionUser from '@/types/SessionUser';
import {
  selectPictureWithAuthor,
  deletePictureById,
} from '@/db/queries/pictures';

export default async function cancelPicture(id: string, user: SessionUser) {
  const picture = await selectPictureWithAuthor(Number(id));

  if (!picture) return err({ reason: 'PictureNotFound' as const });

  if (picture.user_id !== user.id && user.status !== 'moderator') {
    return err({ reason: 'Forbidden' as const });
  }

  if (picture.discord_queue_message_id) {
    await sendDiscordMessage({
      type: 'queue_delete',
      discordQueueMessageId: picture.discord_queue_message_id,
      pictureId: Number(id),
    });
  }

  await deletePictureById(Number(id));

  const [configError] = getConfig();
  if (configError) return err({ reason: 'Config' as const });

  await s3Delete('simpictures-media', `${picture.image}.jpg`);
  await s3Delete('simpictures-processed', `pictures/v2/${picture.image}.jpg`);
  await s3Delete('simpictures-cdn', `pictures/v2/${picture.image}/full.jpg`);
  await s3Delete('simpictures-cdn', `pictures/v2/${picture.image}/small.webp`);

  await discordLogger(
    'Submission cancel',
    `[${user.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${user.username}) removed a submission by [${picture.author_username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${picture.author_username})`,
  );

  return ok(undefined);
}
