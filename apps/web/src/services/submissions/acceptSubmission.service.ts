import 'server-only';

import sendNotification from '@/services/notification.service';
import auditLogger from '@/services/auditLogger.service';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import { ok, err } from '@/lib/utils/result';
import {
  checkQueueAccess,
  checkVoteAccess,
} from '@/services/submissions/screeningAccess';
import { saveScreeningMetadata } from '@/services/submissions/saveScreeningMetadata';
import { getConfig } from '@/lib/config';
import { sessionUserIsAdmin } from '@/lib/utils/authPredicates';
import type { ScreeningMetadataPayload } from '@/schemas/pictureScreener.schema';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  selectPictureById,
  updatePictureAccepted,
  updatePictureSkipped,
  insertPictureScreening,
  selectPriorVotes,
} from '@/db/queries/pictures';
import {
  selectMember,
  incrementUserAcceptedPhotosCount,
  decrementUserRejectedPhotosCount,
} from '@/db/queries/users';
import { updateOpenRejectionAppealsResolved } from '@/db/queries/reports';

export default async function acceptSubmission(
  payload: ScreeningMetadataPayload,
  user: SessionUserRow,
) {
  const [configError, config] = getConfig();
  if (configError) return err({ reason: 'Config' as const });

  const { picture, screenerNotes } = payload;
  /*
   * A forced accept is final at once, whichever queue the picture is in, and
   * may also overturn a rejection. The metadata it saves drops whatever
   * uploader-typed values the admin did not resolve.
   */
  const forced = !!payload.force;
  if (forced && !sessionUserIsAdmin(user))
    return err({ reason: 'AdminOnly' as const });

  const pictureObject = await selectPictureById(picture);
  if (!pictureObject) return err({ reason: 'PictureNotFound' as const });
  const overturnsRejection = forced && pictureObject.status === 'rejected';
  if (pictureObject.status !== 'queued' && !overturnsRejection)
    return err({ reason: 'DecisionAlreadyTaken' as const });

  let isEscalated = false;
  if (!forced) {
    const [accessError, queue] = await checkQueueAccess(picture, user);
    if (accessError) return err(accessError);
    isEscalated = queue.isEscalated;
    // Uploader-typed aircraft/airline/addons must be resolved (Save) via the
    // custom-fields queue before a decision can be taken.
    if (queue.hasCustomFields)
      return err({ reason: 'CustomFieldsUnresolved' as const });
  }

  const priorVotes = await selectPriorVotes(picture);
  if (!forced) {
    const [voteError] = checkVoteAccess(pictureObject, priorVotes, user);
    if (voteError) return err(voteError);
  }

  const authorObject = await selectMember({ id: pictureObject.userId });

  await saveScreeningMetadata(payload);

  // Escalated pictures already went through a disagreement — a single
  // decision on them is final, no second opinion required.
  if (!isEscalated && !forced) {
    const lastDecision = priorVotes[priorVotes.length - 1];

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

  // Accepting is the only way an appeal is resolved, the accepted
  // notification below tells the author
  const resolvedAppeals = overturnsRejection
    ? await updateOpenRejectionAppealsResolved(picture, user.id)
    : [];
  if (overturnsRejection)
    await decrementUserRejectedPhotosCount(pictureObject.userId);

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
      ...(forced && { forced: true }),
    },
  });

  for (const reportId of resolvedAppeals) {
    await auditLogger({
      action: 'report.resolve',
      targetType: 'report',
      targetId: reportId,
      actorId: user.id,
      metadata: {
        reportKind: 'rejection_appeal',
        reportTargetType: 'picture',
      },
    });
  }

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
