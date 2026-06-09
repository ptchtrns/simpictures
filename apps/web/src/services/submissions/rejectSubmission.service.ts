import 'server-only';

import pool from '@/lib/db/pool';
import sendNotification from '@/services/notification.service';
import discordLogger from '@/services/discordLogger.service';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import { generatePictureUrl } from '@simpictures/shared';
import { ok, err } from '@/lib/utils/result';
import type { RejectSubmissionPayload } from '@/schemas/picture.schema';
import type SessionUser from '@/types/SessionUser';

export default async function rejectSubmission(
  payload: RejectSubmissionPayload,
  user: SessionUser,
) {
  const { picture, screenerNotes, rejectionReason } = payload;

  const pictureObject = (
    await pool.query(
      `SELECT id, image, user_id, preview_uuid FROM pictures WHERE id = $1`,
      [picture],
    )
  ).rows[0];
  if (!pictureObject) return err({ reason: 'PictureNotFound' as const });
  if (pictureObject.moderation_status)
    return err({ reason: 'DecisionAlreadyTaken' as const });

  const authorObject = (
    await pool.query(`SELECT email, username FROM users WHERE id = $1`, [
      pictureObject.user_id,
    ])
  ).rows[0];

  await pool.query(
    `UPDATE pictures SET moderation_status = 'rejected', moderation_message = $1, allow_appeals = true, moderation_responsible = $3 WHERE id = $2`,
    [rejectionReason, picture, user.id],
  );

  await sendDiscordMessage({
    type: 'queue_update',
    pictureId: picture,
    status: 'rejected',
  });

  await discordLogger(
    'Picture rejected',
    `[${user.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${user.username}) rejected [submission](${process.env.NEXT_PUBLIC_BASE_URL}/picture/preview/${pictureObject.preview_uuid}) by [${authorObject.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${authorObject.username})`,
  );

  await sendNotification({
    userId: pictureObject.user_id,
    codename: 'picture_rejected',
    instance: picture,
    data: {
      panel: {
        text: "Your picture wasn't approved — here's why",
        link: `/picture/preview/${pictureObject.preview_uuid}`,
        imageUrl: generatePictureUrl(2, pictureObject.image, 'small'),
      },
      email: {
        rejectionReason: rejectionReason,
        imageUrl: generatePictureUrl(2, pictureObject.image, 'full'),
        pictureUrl: `https://simpictures.com/picture/preview/${pictureObject.preview_uuid}`,
        discordInviteUrl: process.env.NEXT_PUBLIC_DISCORD_INVITE_URL ?? '',
      },
    },
  });

  return ok(undefined);
}
