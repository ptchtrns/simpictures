import 'server-only';

import getDistanceBetweenAirports from '@/lib/utils/distance';
import sendNotification from '@/services/notification.service';
import auditLogger from '@/services/auditLogger.service';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import { generatePictureUrl } from '@simpictures/shared';
import { ok, err } from '@/lib/utils/result';
import { sessionUserIsAdmin } from '@/lib/utils/authPredicates';
import { getConfig } from '@/lib/config';
import type { AcceptSubmissionPayload } from '@/schemas/pictureScreener.schema';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  selectPictureById,
  updatePictureAccepted,
  updatePictureSkipped,
  insertPictureScreening,
  selectPriorAcceptRejectScreenings,
  selectIsEscalated,
  deleteAddonPictureRelations,
  insertAddonPictureId,
  selectHasUnresolvedCustomFields,
} from '@/db/queries/pictures';
import {
  selectMember,
  incrementUserAcceptedPhotosCount,
} from '@/db/queries/users';
import { syncGoodUploaderRole } from '@/services/moderation/goodUploaderRole.service';

export default async function acceptSubmission(
  payload: AcceptSubmissionPayload,
  user: SessionUserRow,
) {
  const [configError, config] = getConfig();
  if (configError) return err({ reason: 'Config' as const });

  const {
    picture,
    aircraft,
    aircraftReg,
    airline,
    departure,
    arrival,
    flightNumber,
    callsign,
    blockTime,
    subcategory,
    category,
    locationAirport,
    customLocation,
    description,
    addons,
    screenerNotes,
  } = payload;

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
  // Uploader-typed aircraft/airline/addons must be resolved (Save) via the
  // custom-fields queue before a decision can be taken.
  if (await selectHasUnresolvedCustomFields(picture))
    return err({ reason: 'CustomFieldsUnresolved' as const });

  const authorObject = await selectMember({ id: pictureObject.userId });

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

  const distance: number =
    departure && arrival
      ? await getDistanceBetweenAirports(departure, arrival)
      : 0;

  await insertPictureScreening(
    picture,
    user.id,
    'accept',
    null,
    screenerNotes ?? '',
    true,
  );

  await updatePictureAccepted(picture, {
    // Who decided, not who holds the claim — the queue only ever looks at
    // this column on 'queued' rows, and the Discord embed credits it.
    screeningResponsible: user.id,
    description: description ?? '',
    callsign: callsign ?? null,
    flightNumber: flightNumber ?? null,
    category: category,
    subcategory: subcategory,
    locationString: customLocation ?? null,
    locationAirportId: locationAirport ?? null,
    flightTime: blockTime ? parseInt(blockTime as string, 10) : null,
    airlineId: airline ?? null,
    airlineString: null,
    departureAirportId: departure ?? null,
    arrivalAirportId: arrival ?? null,
    aircraftId: aircraft ?? null,
    aircraftString: null,
    aircraftRegistration: aircraftReg ?? null,
    flightDistance: distance,
  });

  await incrementUserAcceptedPhotosCount(pictureObject.userId);
  await syncGoodUploaderRole(pictureObject.userId);

  // Addons are a separate relation, so the update above does not cover them.
  await deleteAddonPictureRelations(picture);
  for (const addon of addons) {
    await insertAddonPictureId(picture, addon);
  }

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
    data: {
      panel: {
        text: 'Your picture is live on SimPictures!',
        link: `/picture/${picture}`,
        imageUrl: generatePictureUrl(2, pictureObject.image, 'full'),
      },
      email: {
        imageUrl: generatePictureUrl(2, pictureObject.image, 'small'),
        pictureUrl: `https://simpictures.com/picture/${picture}`,
        discordInviteUrl: config.NEXT_PUBLIC_DISCORD_INVITE_URL,
      },
    },
  });

  return ok(undefined);
}
