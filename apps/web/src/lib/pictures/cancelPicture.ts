import 'server-only';

import { S3Client, DeleteObjectCommand } from '@aws-sdk/client-s3';
import pgConnect from '@/lib/db/pgConnect';
import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import axios from 'axios';
import discordLogger from '@/lib/services/discordLogger';
import { s3Delete } from '../imageProcessing/s3Operations';

export default async function cancelPicture(id: string) {
  const user = await getSessionUser();
  const client = await pgConnect();

  if (!user) {
    return false;
  }

  try {
    const picture = (
      await client.query(
        `SELECT p.image, p.user_id, u.username AS author_username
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

    // Remove submission from discord queue channel
    // Important: done BEFORE deleting from the database
    await axios
      .delete(
        `${process.env.DISCORD_SERVICE_BASE_URL}/discord/queue?id=${id}`,
        {
          headers: {
            'X-API-KEY': process.env.DISCORD_SERVICE_KEY,
          },
        },
      )
      .then((response) => {
        console.log('Success:', response.data);
      })
      .catch((error) => {
        console.error('Error:', error);
      });

    await client.query(`DELETE FROM pictures WHERE id = $1`, [id]);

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
    await s3Delete('simpictures-uploads', `pictures/v2/${picture.image}.jpg`);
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
