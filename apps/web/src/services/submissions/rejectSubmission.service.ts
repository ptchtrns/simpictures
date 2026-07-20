import 'server-only';

import sendNotification from '@/services/notification.service';
import discordLogger from '@/services/discordLogger.service';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import {
  generatePictureUrl,
  getRejectionReasonLabel,
} from '@simpictures/shared';
import { ok, err } from '@/lib/utils/result';
import { getConfig } from '@/lib/config';
import type { RejectSubmissionPayload } from '@/schemas/picture.schema';
import type SessionUser from '@/types/SessionUser';
import {
  selectPictureById,
  updatePictureRejected,
  insertPictureScreening,
} from '@/db/queries/pictures';
import { selectMember } from '@/db/queries/users';

export default async function rejectSubmission(
  payload: RejectSubmissionPayload,
  user: SessionUser,
) {
  const [configError, config] = getConfig();
  if (configError) return err({ reason: 'Config' as const });

  const { picture, rejectionReasons, screenerNotes } = payload;

  const pictureObject = await selectPictureById(picture);
  if (!pictureObject) return err({ reason: 'PictureNotFound' as const });
  if (
    pictureObject.screeningStatus === 'rejected' ||
    pictureObject.screeningStatus === 'accepted'
  )
    return err({ reason: 'DecisionAlreadyTaken' as const });

  const authorObject = await selectMember({ id: pictureObject.userId });

  await insertPictureScreening(
    picture,
    user.id,
    'reject',
    rejectionReasons,
    screenerNotes ?? '',
    true,
  );

  const reasonLabels = rejectionReasons.map(getRejectionReasonLabel);

  await updatePictureRejected(picture, reasonLabels.join('\n'), user.id);

  await sendDiscordMessage({
    type: 'queue_update',
    pictureId: picture,
    status: 'rejected',
  });

  await discordLogger(
    'Picture rejected',
    `[${user.username}](${config.NEXT_PUBLIC_BASE_URL}/member/${user.username}) rejected [submission](${config.NEXT_PUBLIC_BASE_URL}/picture/preview/${pictureObject.previewUuid}) by [${authorObject?.username}](${config.NEXT_PUBLIC_BASE_URL}/member/${authorObject?.username})`,
  );

  await sendNotification({
    userId: pictureObject.userId,
    codename: 'picture_rejected',
    instance: picture,
    data: {
      panel: {
        text: "Your picture wasn't approved — here's why",
        link: `/picture/preview/${pictureObject.previewUuid}`,
        imageUrl: generatePictureUrl(2, pictureObject.image, 'small'),
      },
      email: {
        rejectionReasons: reasonLabels,
        imageUrl: generatePictureUrl(2, pictureObject.image, 'full'),
        pictureUrl: `https://simpictures.com/picture/preview/${pictureObject.previewUuid}`,
        discordInviteUrl: config.NEXT_PUBLIC_DISCORD_INVITE_URL,
      },
    },
  });

  return ok(undefined);
}
