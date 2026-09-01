import 'server-only';

import sendNotification from '@/services/notification.service';
import auditLogger from '@/services/auditLogger.service';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import {
  buildRejectionLines,
  CUSTOM_REJECTION_REASON_ID,
  generatePictureUrl,
} from '@simpictures/shared';
import { ok, err } from '@/lib/utils/result';
import { sessionUserIsAdmin } from '@/lib/utils/authPredicates';
import { getConfig } from '@/lib/config';
import type { RejectSubmissionPayload } from '@/schemas/pictureScreener.schema';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  selectPictureById,
  updatePictureRejected,
  updatePictureSkipped,
  insertPictureScreening,
  selectPriorAcceptRejectScreenings,
  selectIsEscalated,
  selectHasUnresolvedCustomFields,
} from '@/db/queries/pictures';
import {
  selectMember,
  incrementUserRejectedPhotosCount,
} from '@/db/queries/users';
import { syncGoodUploaderRole } from '@/services/moderation/goodUploaderRole.service';

export default async function rejectSubmission(
  payload: RejectSubmissionPayload,
  user: SessionUserRow,
) {
  const [configError, config] = getConfig();
  if (configError) return err({ reason: 'Config' as const });

  const { picture, rejectionReasons, screenerNotes } = payload;
  // The text only means anything next to its marker, so a leftover from a
  // screener who ticked 'custom' and then unticked it is dropped here.
  const customReason = rejectionReasons.includes(CUSTOM_REJECTION_REASON_ID)
    ? (payload.customReason?.trim() ?? null)
    : null;

  const pictureObject = await selectPictureById(picture);
  if (!pictureObject) return err({ reason: 'PictureNotFound' as const });
  if (
    pictureObject.status === 'rejected' ||
    pictureObject.status === 'accepted'
  )
    return err({ reason: 'DecisionAlreadyTaken' as const });
  // A screener can reach an escalated picture by id without going through the
  // admin-only pull, so the route guard alone is not enough.
  const isEscalated = await selectIsEscalated(picture);
  if (isEscalated && !sessionUserIsAdmin(user))
    return err({ reason: 'EscalatedAdminOnly' as const });

  const authorObject = await selectMember({ id: pictureObject.userId });

  const priorDecisions = await selectPriorAcceptRejectScreenings(picture);

  // Escalated pictures already went through a disagreement, and custom-field
  // pictures don't need a second opinion to reject — a bad picture is bad
  // regardless of whether its aircraft/airline text is resolved.
  const isCustomFieldQueue = await selectHasUnresolvedCustomFields(picture);
  if (!isEscalated && !isCustomFieldQueue) {
    const lastDecision = priorDecisions[priorDecisions.length - 1];

    if (!lastDecision) {
      await insertPictureScreening(
        picture,
        user.id,
        'reject',
        rejectionReasons,
        screenerNotes ?? '',
        false,
        customReason,
      );
      await updatePictureSkipped(picture);
      await sendDiscordMessage({ type: 'queue_update', pictureId: picture });
      await auditLogger({
        action: 'picture.reject_pending_second_opinion',
        targetType: 'picture',
        targetId: picture,
        actorId: user.id,
        metadata: {
          authorId: pictureObject.userId,
          authorUsername: authorObject?.username,
          previewUuid: pictureObject.previewUuid,
          rejectionReasons: buildRejectionLines(rejectionReasons, [
            customReason,
          ]),
        },
      });
      return ok(undefined);
    }

    if (lastDecision.action !== 'reject') {
      await insertPictureScreening(
        picture,
        user.id,
        'reject',
        rejectionReasons,
        screenerNotes ?? '',
        false,
        customReason,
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
    'reject',
    rejectionReasons,
    screenerNotes ?? '',
    true,
    customReason,
  );

  /*
   * Both screeners rejected, so both sets of grounds hold — the author is
   * shown the union of them, with no hint of who wrote what.
   *
   * Unless an admin resolving the escalation judged the earlier grounds
   * wrong and set `ignore_reject_reasons`, in which case only the reasons
   * given here reach the author.
   */
  const priorRejects = pictureObject.ignoreRejectReasons
    ? []
    : priorDecisions.filter((decision) => decision.action === 'reject');
  const allReasonIds = Array.from(
    new Set([
      ...priorRejects.flatMap((decision) => decision.reasons ?? []),
      ...rejectionReasons,
    ]),
  );
  const reasonLabels = buildRejectionLines(allReasonIds, [
    ...priorRejects.map((decision) => decision.customReason),
    customReason,
  ]);

  await updatePictureRejected(picture, reasonLabels.join('\n'), user.id);
  await incrementUserRejectedPhotosCount(pictureObject.userId);
  await syncGoodUploaderRole(pictureObject.userId);

  await sendDiscordMessage({ type: 'queue_update', pictureId: picture });

  await auditLogger({
    action: 'picture.reject',
    targetType: 'picture',
    targetId: picture,
    actorId: user.id,
    metadata: {
      authorId: pictureObject.userId,
      authorUsername: authorObject?.username,
      previewUuid: pictureObject.previewUuid,
      rejectionReasons: reasonLabels,
    },
  });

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
