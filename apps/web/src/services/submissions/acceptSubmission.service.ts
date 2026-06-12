import 'server-only';

import getDistanceBetweenAirports from '@/lib/utils/distance';
import sendNotification from '@/services/notification.service';
import discordLogger from '@/services/discordLogger.service';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import { generatePictureUrl } from '@simpictures/shared';
import { ok, err } from '@/lib/utils/result';
import type { AcceptSubmissionPayload } from '@/schemas/picture.schema';
import type SessionUser from '@/types/SessionUser';
import {
  selectPictureById,
  updatePictureAccepted,
} from '@/db/queries/pictures';
import { selectMember } from '@/db/queries/users';

export default async function acceptSubmission(
  payload: AcceptSubmissionPayload,
  user: SessionUser,
) {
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
    locationType,
    locationAirport,
    customLocation,
    description,
    screenerNotes,
  } = payload;

  const pictureObject = await selectPictureById(picture);
  if (!pictureObject) return err({ reason: 'PictureNotFound' as const });
  if (pictureObject.moderation_status)
    return err({ reason: 'DecisionAlreadyTaken' as const });

  const authorObject = await selectMember({ id: pictureObject.user_id });

  const distance: number =
    departure && arrival
      ? await getDistanceBetweenAirports(departure, arrival)
      : 0;

  await updatePictureAccepted(picture, {
    moderationResponsible: user.id,
    description: description ?? '',
    callsign: callsign ?? null,
    flightNumber: flightNumber ?? null,
    locationPrefix: locationType,
    locationString: customLocation ?? null,
    locationAirportId: locationAirport ?? null,
    flightTime: blockTime ? parseInt(blockTime as string, 10) : null,
    airlineId: airline ?? null,
    departureAirportId: departure ?? null,
    arrivalAirportId: arrival ?? null,
    aircraftId: aircraft ?? null,
    aircraftRegistration: aircraftReg ?? null,
    flightDistance: distance,
    notes: screenerNotes ?? '',
  });

  await sendDiscordMessage({
    type: 'queue_update',
    pictureId: picture,
    status: 'accepted',
  });
  await sendDiscordMessage({ type: 'feed', pictureId: picture });

  await discordLogger(
    'Picture accepted',
    `[${user.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${user.username}) accepted [submission](${process.env.NEXT_PUBLIC_BASE_URL}/picture/${picture}) by [${authorObject?.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${authorObject?.username})`,
  );

  await sendNotification({
    userId: pictureObject.user_id,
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
        discordInviteUrl: process.env.NEXT_PUBLIC_DISCORD_INVITE_URL ?? '',
      },
    },
  });

  return ok(undefined);
}
