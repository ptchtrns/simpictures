import 'server-only';

import pool from '@/lib/db/pool';
import discordLogger from '@/services/discordLogger.service';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import { s3Delete } from '../s3.service';
import { getConfig } from '@/lib/config';
import { ok, err } from '@/lib/utils/result';
import type SessionUser from '@/types/SessionUser';

export default async function cancelPicture(id: string, user: SessionUser) {
  const picture = (
    await pool.query(
      `SELECT p.image, p.user_id, u.username AS author_username, discord_queue_message_id
       FROM pictures p
       JOIN users u ON u.id = p.user_id
       WHERE p.id = $1`,
      [id],
    )
  ).rows[0];

  if (!picture) return err({ reason: 'PictureNotFound' as const });

  if (picture.user_id !== user.id && user.status !== 'moderator') {
    return err({ reason: 'Forbidden' as const });
  }

  await sendDiscordMessage({
    type: 'queue_delete',
    discordQueueMessageId: picture.discord_queue_message_id,
    pictureId: Number(id),
  });

  await pool.query(`DELETE FROM pictures WHERE id = $1`, [id]);

  // TODO: put this in getS3Client and generate error there instead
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
