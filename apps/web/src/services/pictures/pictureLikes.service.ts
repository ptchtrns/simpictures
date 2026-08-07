import 'server-only';

import sendNotification from '@/services/notification.service';
import { generatePictureUrl } from '@simpictures/shared';
import { ok, err } from '@/lib/utils/result';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  selectPictureById,
  selectPictureLikedUsers,
  selectPictureLikeExists,
  insertPictureLike,
  deletePictureLike,
  selectPictureLikeCount,
} from '@/db/queries/pictures';

export async function getPictureLikes(pictureId: number) {
  const picture = await selectPictureById(pictureId);
  if (!picture) return err({ reason: 'PictureNotFound' as const });

  const likedUsers = await selectPictureLikedUsers(pictureId);
  return ok(likedUsers);
}

export async function addPictureLike(pictureId: number, user: SessionUserRow) {
  const picture = await selectPictureById(pictureId);
  if (!picture) return err({ reason: 'PictureNotFound' as const });

  const exists = await selectPictureLikeExists(pictureId, user.id);
  if (!exists) {
    await insertPictureLike(pictureId, user.id);
  }

  const currentCount = await selectPictureLikeCount(pictureId);

  if (currentCount == 5) {
    await sendNotification({
      userId: picture.userId,
      codename: 'picture_like_5',
      instance: pictureId,
      data: {
        panel: {
          text: 'Your picture got 5 likes!',
          link: `/picture/${pictureId}`,
          imageUrl: generatePictureUrl(
            picture.storageVersion as 1 | 2,
            picture.image,
            'full',
          ),
        },
        email: {
          imageUrl: generatePictureUrl(
            picture.storageVersion as 1 | 2,
            picture.image,
            'small',
          ),
          pictureUrl: `https://simpictures.com/picture/${pictureId}`,
          likesNumber: 5,
        },
      },
    });
  } else if (currentCount == 15) {
    await sendNotification({
      userId: picture.userId,
      codename: 'picture_like_15',
      instance: pictureId,
      data: {
        panel: {
          text: 'Your picture got 15 likes!',
          link: `/picture/${pictureId}`,
          imageUrl: generatePictureUrl(
            picture.storageVersion as 1 | 2,
            picture.image,
            'full',
          ),
        },
        email: {
          imageUrl: generatePictureUrl(
            picture.storageVersion as 1 | 2,
            picture.image,
            'small',
          ),
          pictureUrl: `https://simpictures.com/picture/${pictureId}`,
          likesNumber: 15,
        },
      },
    });
  }

  return ok(undefined);
}

export async function removePictureLike(
  pictureId: number,
  user: SessionUserRow,
) {
  const picture = await selectPictureById(pictureId);
  if (!picture) return err({ reason: 'PictureNotFound' as const });

  const exists = await selectPictureLikeExists(pictureId, user.id);
  if (exists) {
    await deletePictureLike(pictureId, user.id);
  }

  return ok(undefined);
}
