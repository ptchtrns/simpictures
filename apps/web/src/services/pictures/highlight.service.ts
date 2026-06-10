import 'server-only';

import pool from '@/lib/db/pool';
import discordLogger from '@/services/discordLogger.service';
import sendNotification from '@/services/notification.service';
import { generatePictureUrl } from '@simpictures/shared';
import { ok, err } from '@/lib/utils/result';
import type SessionUser from '@/types/SessionUser';

export async function highlightPicture(id: number, user: SessionUser) {
  const info = (
    await pool.query(
      `SELECT user_id, image, storage_version FROM pictures WHERE id = $1`,
      [id],
    )
  ).rows[0];

  if (!info) return err({ reason: 'PictureNotFound' as const });

  await pool.query(
    `INSERT INTO highlighted_pictures (picture_id, highlighted_by)
     VALUES ($1,$2) ON CONFLICT (picture_id) DO NOTHING`,
    [id, user.id],
  );

  await sendNotification({
    userId: info.user_id,
    codename: 'picture_highlighted',
    instance: id,
    data: {
      panel: {
        text: 'Congrats, your picture has been highlighted!',
        link: `/picture/${id}`,
        imageUrl: generatePictureUrl(info.storage_version, info.image, 'full'),
      },
      email: {
        imageUrl: generatePictureUrl(info.storage_version, info.image, 'small'),
        pictureUrl: `https://simpictures.com/picture/${id}`,
      },
    },
  });

  await discordLogger(
    'Submission highlighted',
    `Submission #${id} highlighted by ${user.username}`,
  );

  return ok(undefined);
}
