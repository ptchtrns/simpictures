import 'server-only';

import sendNotification from '@/services/notification.service';
import auditLogger from '@/services/auditLogger.service';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import { ok, err } from '@/lib/utils/result';
import { checkQueueAccess } from '@/services/submissions/screeningAccess';
import { saveScreeningMetadata } from '@/services/submissions/saveScreeningMetadata';
import { getConfig } from '@/lib/config';
import type { ScreeningMetadataPayload } from '@/schemas/pictureScreener.schema';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  selectPictureById,
  updatePictureAccepted,
  updatePictureSkipped,
  insertPictureScreening,
  selectPriorAcceptRejectScreenings,
} from '@/db/queries/pictures';
import {
  selectMember,
  incrementUserAcceptedPhotosCount,
} from '@/db/queries/users';

export default async function acceptSubmission(
  payload: ScreeningMetadataPayload,
  user: SessionUserRow,
) {
  const [configError, config] = getConfig();
  if (configError) return err({ reason: 'Config' as const });

  const { picture, screenerNotes } = payload;

  const pictureObject = await selectPictureById(picture);
  if (!pictureObject) return err({ reason: 'PictureNotFound' as const });
  if (
    pictureObject.status === 'rejected' ||
    pictureObject.status === 'accepted'
  )
    return err({ reason: 'DecisionAlreadyTaken' as const });
  const [accessError, queue] = await checkQueueAccess(picture, user);
  if (accessError) return err(accessError);
  const { isEscalated } = queue;
  // Uploader-typed aircraft/airline/addons must be resolved (Save) via the
  // custom-fields queue before a decision can be taken.
  if (queue.hasCustomFields)
    return err({ reason: 'CustomFieldsUnresolved' as const });

  const authorObject = await selectMember({ id: pictureObject.userId });

  await saveScreeningMetadata(payload);

  // Escalated pictures already went through a disagreement — a single
  // decision on them is final, no second opinion required.
  if (!isEscalated) {
    const priorDecisions = await selectPriorAcceptRejectScreenings(picture);
    const lastDecision = priorDecisions[priorDecisions.length - 1];

    if (!lastDecision) {
      await insertPictureScreening(
        picture,
        user.id,
        'accept',
        null,
        screenerNotes ?? '',
        false,
      );
      await updatePictureSkipped(picture);
      await sendDiscordMessage({ type: 'queue_update', pictureId: picture });
      await auditLogger({
        action: 'picture.accept_pending_second_opinion',
        targetType: 'picture',
        targetId: picture,
        actorId: user.id,
        metadata: {
          authorId: pictureObject.userId,
          authorUsername: authorObject?.username,
          previewUuid: pictureObject.previewUuid,
        },
      });
      return ok(undefined);
    }

    if (lastDecision.action !== 'accept') {
      await insertPictureScreening(
        picture,
        user.id,
        'accept',
        null,
        screenerNotes ?? '',
        false,
      );
      await updatePictureSkipped(picture);
      await sendDiscordMessage({ type: 'queue_update', pictureId: picture });
      await auditLogger({
        action: 'picture.escalate',
        targetType: 'picture',
        targetId: picture,
        actorId: user.id,
        metadata: {
          authorId: pictureObject.userId,
          authorUsername: authorObject?.username,
          previewUuid: pictureObject.previewUuid,
        },
      });
      return ok(undefined);
    }
  }

  await insertPictureScreening(
    picture,
    user.id,
    'accept',
    null,
    screenerNotes ?? '',
    true,
  );

  // Who decided, not who holds the claim — the queue only ever looks at
  // this column on 'queued' rows, and the Discord embed credits it.
  await updatePictureAccepted(picture, user.id);

  await incrementUserAcceptedPhotosCount(pictureObject.userId);

  await sendDiscordMessage({ type: 'queue_update', pictureId: picture });
  await sendDiscordMessage({ type: 'feed', pictureId: picture });

  await auditLogger({
    action: 'picture.accept',
    targetType: 'picture',
    targetId: picture,
    actorId: user.id,
    metadata: {
      authorId: pictureObject.userId,
      authorUsername: authorObject?.username,
      previewUuid: pictureObject.previewUuid,
    },
  });

  await sendNotification({
    userId: pictureObject.userId,
    codename: 'picture_accepted',
    instance: picture,
    text: 'Your picture is live on SimPictures!',
    link: `/picture/${picture}`,
    picture: { storageVersion: 2, image: pictureObject.image },
    email: {
      discordInviteUrl: config.NEXT_PUBLIC_DISCORD_INVITE_URL,
    },
  });

  return ok(undefined);
}
