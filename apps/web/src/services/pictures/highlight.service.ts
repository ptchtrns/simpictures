import 'server-only';

import discordLogger from '@/services/discordLogger.service';
import sendNotification from '@/services/notification.service';
import { generatePictureUrl } from '@simpictures/shared';
import { ok, err } from '@/lib/utils/result';
import type SessionUser from '@/types/SessionUser';
import {
  selectPictureById,
  insertHighlightedPicture,
} from '@/db/queries/pictures';

export async function highlightPicture(id: number, user: SessionUser) {
  const info = await selectPictureById(id);
  if (!info) return err({ reason: 'PictureNotFound' as const });

  await insertHighlightedPicture(id, user.id);

  await sendNotification({
    userId: info.user_id,
    codename: 'picture_highlighted',
    instance: id,
    data: {
      panel: {
        text: 'Congrats, your picture has been highlighted!',
        link: `/picture/${id}`,
        imageUrl: generatePictureUrl(
          info.storage_version as 1 | 2,
          info.image,
          'full',
        ),
      },
      email: {
        imageUrl: generatePictureUrl(
          info.storage_version as 1 | 2,
          info.image,
          'small',
        ),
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
