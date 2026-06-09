import 'server-only';

import pool from '@/lib/db/pool';
import getDistanceBetweenAirports from '@/lib/utils/distance';
import { getSessionUser } from '@/services/auth/getSessionUser';
import handleValidationError from '@/lib/utils/handleValidationError';
import sendNotification from '@/services/notification.service';
import discordLogger from '@/services/discordLogger.service';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import { ApiResponse } from '@/app/types/response';
import { sessionUserIsModerator } from '@/lib/utils/authPredicates';
import { generatePictureUrl } from '@simpictures/shared';
import { acceptSchema } from '@/schemas/picture.schema';

export type AcceptSubmissionPayload = {
  picture: number;
  aircraft: number | string;
  aircraftReg?: string;
  airline?: number | string;
  departure?: number;
  arrival?: number;
  flightNumber?: string;
  callsign?: string;
  blockTime?: string;
  locationType: string;
  locationAirport?: number;
  customLocation?: string;
  description: string;
  addons: (string | number)[];
  screenerNotes: string;
};

const allowedFields = [
  'picture',
  'aircraft',
  'aircraftReg',
  'airline',
  'departure',
  'arrival',
  'flightNumber',
  'callsign',
  'blockTime',
  'locationType',
  'locationAirport',
  'customLocation',
  'description',
  'addons',
  'screenerNotes',
] as const;

export default async function acceptSubmission(
  payload: AcceptSubmissionPayload,
) {
  const user = await getSessionUser();

  if (!sessionUserIsModerator(user)) {
    return {
      message: 'Unauthorized to perform this action',
    } satisfies ApiResponse;
  }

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
    addons,
    description,
    screenerNotes,
  } = payload;

  const pictureObject = (
    await pool.query(
      `SELECT id, image, user_id, preview_uuid FROM pictures WHERE id = $1`,
      [picture],
    )
  ).rows[0];
  if (!pictureObject) {
    return { message: 'Picture not found' } satisfies ApiResponse;
  }
  if (pictureObject.moderation_status) {
    return { message: 'Decision already taken' } satisfies ApiResponse;
  }

  const authorObject = (
    await pool.query(`SELECT email, username FROM users WHERE id = $1`, [
      pictureObject.user_id,
    ])
  ).rows[0];

  const distance: number =
    departure && arrival
      ? await getDistanceBetweenAirports(departure, arrival)
      : 0;

  const validation = acceptSchema.safeParse({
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
    addons,
    description,
    screenerNotes,
  });

  if (!validation.success) {
    const { root, fieldErrors } = handleValidationError(
      validation.error,
      allowedFields,
    );
    return { message: root, fieldErrors } satisfies ApiResponse;
  }

  await pool.query(
    `
    UPDATE pictures
    SET
      is_published = TRUE,
      moderation_status = 'accepted',
      moderation_message = null,
      moderation_responsible = $1,
      description = $2,
      callsign = $3,
      flight_number = $4,
      location_prefix = $5,
      location_string = $6,
      location_airport_id = $7,
      flight_time = $8,
      airline_id = $9,
      departure_airport_id = $10,
      arrival_airport_id = $11,
      aircraft_id = $12,
      aircraft_registration = $13,
      flight_distance = $14,
      notes = $15
    WHERE id = $16
    `,
    [
      user?.id,
      description,
      callsign,
      flightNumber,
      locationType,
      customLocation,
      locationAirport,
      blockTime,
      airline,
      departure,
      arrival,
      aircraft,
      aircraftReg,
      distance,
      screenerNotes,
      picture,
    ],
  );

  await sendDiscordMessage({
    type: 'queue_update',
    pictureId: picture,
    status: 'accepted',
  });
  await sendDiscordMessage({ type: 'feed', pictureId: picture });

  await discordLogger(
    'Picture accepted',
    `[${user.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${user.username}) accepted [submission](${process.env.NEXT_PUBLIC_BASE_URL}/picture/${picture}) by [${authorObject.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${authorObject.username})`,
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

  return {} satisfies ApiResponse;
}
