import 'server-only';

import { S3Client, DeleteObjectCommand } from '@aws-sdk/client-s3';
import pool from '@/lib/db/pool';
import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import discordLogger from '@/lib/services/discordLogger';
import { sendDiscordMessage } from '@/lib/services/discordSqs';
import { s3Delete } from '../imageProcessing/s3Operations';

export default async function cancelPicture(id: string) {
  const user = await getSessionUser();

  if (!user) {
    return false;
  }

  try {
    const picture = (
      await pool.query(
        `SELECT p.image, p.user_id, u.username AS author_username, discord_queue_message_id
         FROM pictures p
         JOIN users u ON u.id = p.user_id
         WHERE p.id = $1`,
        [id],
      )
    ).rows[0];

    if (!picture) {
      // if there is no such picture
      return false;
    }

    if (picture.user_id !== user.id && user.status !== 'moderator') {
      // if user is not the same or not moderator
      return false;
    }

    // Important: done BEFORE deleting from the database
    await sendDiscordMessage({
      type: 'queue_delete',
      discordQueueMessageId: picture.discord_queue_message_id,
      pictureId: Number(id),
    });

    await pool.query(`DELETE FROM pictures WHERE id = $1`, [id]);

    if (
      !process.env.AWS_REGION ||
      !process.env.AWS_ACCESS_KEY_ID ||
      !process.env.AWS_SECRET_ACCESS_KEY
    ) {
      return false;
    }

    const s3client: S3Client = new S3Client({
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
    });

    await s3Delete('simpictures-media', `${picture.image}.jpg`);
    await s3Delete('simpictures-processed', `pictures/v2/${picture.image}.jpg`);
    await s3Delete('simpictures-cdn', `pictures/v2/${picture.image}/full.jpg`);
    await s3Delete(
      'simpictures-cdn',
      `pictures/v2/${picture.image}/small.webp`,
    );

    await discordLogger(
      'Submission cancel',
      `[${user.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${user.username}) removed a submission by [${picture.author_username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${picture.author_username})`,
    );

    return true;
  } catch (err: unknown) {
    console.log(err);
    return console.log('picture cancel error: ' + err);
  }
}
