import 'server-only';

import sendNotification from '@/services/notification.service';
import auditLogger from '@/services/auditLogger.service';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import {
  buildRejectionLines,
  CUSTOM_REJECTION_REASON_ID,
} from '@simpictures/shared';
import { ok, err } from '@/lib/utils/result';
import {
  checkQueueAccess,
  checkVoteAccess,
} from '@/services/submissions/screeningAccess';
import { getConfig } from '@/lib/config';
import { sessionUserIsAdmin } from '@/lib/utils/authPredicates';
import type { RejectSubmissionPayload } from '@/schemas/pictureScreener.schema';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  selectPictureById,
  updatePictureRejected,
  updatePictureSkipped,
  insertPictureScreening,
  selectPriorVotes,
  updateRejectScreeningsIgnored,
} from '@/db/queries/pictures';
import {
  selectMember,
  incrementUserRejectedPhotosCount,
  decrementUserAcceptedPhotosCount,
} from '@/db/queries/users';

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

  // A forced rejection is final at once, whichever queue the picture is in,
  // and may also take down an accepted picture
  const forced = !!payload.force;
  if (forced && !sessionUserIsAdmin(user))
    return err({ reason: 'AdminOnly' as const });

  const pictureObject = await selectPictureById(picture);
  if (!pictureObject) return err({ reason: 'PictureNotFound' as const });
  const revokesAcceptance = forced && pictureObject.status === 'accepted';
  if (pictureObject.status !== 'queued' && !revokesAcceptance)
    return err({ reason: 'DecisionAlreadyTaken' as const });

  let isEscalated = false;
  let hasCustomFields = false;
  if (!forced) {
    const [accessError, queue] = await checkQueueAccess(picture, user);
    if (accessError) return err(accessError);
    ({ isEscalated, hasCustomFields } = queue);
  }

  const priorVotes = await selectPriorVotes(picture);
  if (!forced) {
    const [voteError] = checkVoteAccess(pictureObject, priorVotes, user);
    if (voteError) return err(voteError);
  }

  // checkQueueAccess already limits escalated pictures to senior screeners.
  // Outside an escalation both rejections stand on their own, and neither
  // screener may overrule the other's reasoning. A forcing admin may.
  const ignoreOtherReasons = !!payload.ignoreOtherReasons;
  if (ignoreOtherReasons && !isEscalated && !forced)
    return err({ reason: 'NotEscalated' as const });

  const authorObject = await selectMember({ id: pictureObject.userId });

  // Escalated pictures already went through a disagreement, and custom-field
  // pictures don't need a second opinion to reject — a bad picture is bad
  // regardless of whether its aircraft/airline text is resolved.
  if (!isEscalated && !hasCustomFields && !forced) {
    const lastDecision = priorVotes[priorVotes.length - 1];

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

  // Flags only the earlier rows, the final one is inserted after.
  if (ignoreOtherReasons) await updateRejectScreeningsIgnored(picture);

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
   * Except when the senior screener resolving the escalation chose to ignore
   * the earlier grounds, so only the reasons given here reach the author.
   * Rows flagged `reasons_ignored` before that choice moved to the reject
   * form are still honoured.
   */
  // Votes from before an acceptance were already overruled by it
  const priorRejects = priorVotes.filter(
    (decision) =>
      !revokesAcceptance &&
      decision.action === 'reject' &&
      !ignoreOtherReasons &&
      !decision.reasonsIgnored,
  );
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
  if (revokesAcceptance)
    await decrementUserAcceptedPhotosCount(pictureObject.userId);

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
      ...(ignoreOtherReasons && { ignoreRejectReasons: true }),
      ...(forced && { forced: true }),
      ...(revokesAcceptance && { revokedAcceptance: true }),
    },
  });

  await sendNotification({
    userId: pictureObject.userId,
    codename: 'picture_rejected',
    instance: picture,
    text: "Your picture wasn't approved — here's why",
    link: `/picture/preview/${pictureObject.previewUuid}`,
    picture: { storageVersion: 2, image: pictureObject.image },
    email: {
      rejectionReasons: reasonLabels,
      discordInviteUrl: config.NEXT_PUBLIC_DISCORD_INVITE_URL,
    },
  });

  return ok(undefined);
}
