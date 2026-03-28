import 'server-only';

import { z } from 'zod';
import getDistanceBetweenAirports from '@/lib/services/distance';
import pgConnect from '@/lib/db/pgConnect';
import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import handleValidationError from '@/lib/utils/handleValidationError';
import sendNotification from '@/lib/services/notificationService';
import discordLogger from '@/lib/services/discordLogger';
import axios from 'axios';
import {
  createErrorResponse,
  createResponse,
} from '@/lib/utils/createResponse';
import { locationTypes } from '@simpictures/shared';
import { sessionUserIsModerator } from '@/lib/services/auth/authPredicates';
import { generatePictureUrl } from '../pictures/generatePictureUrl';

export type SubmissionPayload = {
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
  rejectionReason: string;
  action: 'edit' | 'accept' | 'reject';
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
  'rejectionReason',
  'action',
] as const;

export default async function submission(payload: SubmissionPayload) {
  const user = await getSessionUser();

  const client = await pgConnect();

  if (!sessionUserIsModerator(user)) {
    return createErrorResponse('Unauthorized to perform this action');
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
    rejectionReason,
    action,
  } = payload;

  const pictureObject = (
    await client.query(
      `SELECT id, image, user_id, preview_uuid FROM pictures WHERE id = $1`,
      [picture],
    )
  ).rows[0];
  if (!pictureObject) {
    return createErrorResponse('Picture not found');
  }
  if (pictureObject.moderation_status) {
    return createErrorResponse('Decision already taken');
  }
  const authorObject = (
    await client.query(`SELECT email, username FROM users WHERE id = $1`, [
      pictureObject.user_id,
    ])
  ).rows[0];

  async function edit() {
    const Data = z
      .object({
        picture: z.number(),
        aircraft: z.union([
          z
            .string()
            .min(2, {
              message: 'Aircraft should be at least two characters long',
            })
            .max(100, {
              message: 'Aircraft must be 100 or less characters long',
            }),
          z.number(),
        ]),
        aircraftReg: z.string().max(10, {
          message:
            'Aircraft registration number must be 10 or less characters long',
        }),
        airline: z.union([
          z
            .string()
            .min(2, {
              message: 'Airline should be at least two characters long',
            })
            .max(100, {
              message: 'Airline must be 100 or less characters long',
            })
            .optional(),
          z.number(),
        ]),
        departure: z.number().optional(),
        arrival: z.number().optional(),
        flightNumber: z.string().max(8, {
          message: 'Flight number must be 8 or less characters long',
        }),
        callsign: z
          .string()
          .max(10, { message: 'Callsign must be 10 or less characters long' }),
        blockTime: z.string().regex(/^[0-9]{4}$/, {
          message: 'Block time must be exactly 4 digits long (0-9)',
        }),
        locationType: z.enum(
          locationTypes.map((item) => item.value),
          { message: 'Location type is incorrect' },
        ),
        locationAirport: z.number().nullish(),
        customLocation: z
          .string()
          .max(100, { message: 'Location must be 100 or less characters long' })
          .nullish(),
        addons: z.array(
          z.union([
            z
              .string()
              .min(2, {
                message: 'Addon name must be 2 or more characters long',
              })
              .max(100, {
                message: 'Addon name must be 100 or less characters long',
              }),
            z.number(),
          ]),
        ),
        description: z.string().max(1000, {
          message: 'Description must be 1000 or less characters long',
        }),
      })
      .superRefine((data, ctx) => {
        if (data.locationType === 'cruise') {
          if (data.customLocation == null) {
            ctx.addIssue({
              code: 'custom',
              message: 'Custom location is required',
              path: ['customLocation'],
            });
          }
        } else {
          if (data.locationAirport == null) {
            ctx.addIssue({
              code: 'custom',
              message: 'Location airport is required',
              path: ['locationAirport'],
            });
          }
        }

        if (
          (data.departure && !data.arrival) ||
          (!data.departure && data.arrival)
        ) {
          const message =
            'Both departure and arrival must be provided together or neither should be present.';
          ctx.addIssue({
            code: 'custom',
            message,
            path: ['departure'],
          });
          ctx.addIssue({
            code: 'custom',
            message,
            path: ['arrival'],
          });
        }
      });

    const validation = Data.safeParse({
      picture: picture,
      aircraft: aircraft,
      aircraftReg: aircraftReg,
      airline: airline,
      departure: departure,
      arrival: arrival,
      flightNumber: flightNumber,
      callsign: callsign,
      blockTime: blockTime,
      locationType: locationType,
      locationAirport: locationAirport,
      customLocation: customLocation,
      addons: addons,
      description: description,
      screenerNotes: screenerNotes,
    });

    if (!validation.success) {
      const { root, fieldErrors } = handleValidationError(
        validation.error,
        allowedFields,
      );
      return createErrorResponse(root, fieldErrors);
    }

    await client.query(
      `
      UPDATE pictures
      SET
        description = $1,
        callsign = $2,
        flight_number = $3,
        location_prefix = $4,
        location_string = $5,
        location_airport_id = $6,
        flight_time = $7,
        airline_id = $8,
        departure_airport_id = $9,
        arrival_airport_id = $10,
        aircraft_id = $11,
        aircraft_registration = $12,
        notes = $13
      WHERE id = $14
      `,
      [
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
        screenerNotes,
        picture,
      ],
    );

    await client.query(
      `
      DELETE FROM addons_pictures_relations WHERE picture_id = $1
      `,
      [picture],
    );
    for (const addon of addons) {
      await client.query(
        `
        INSERT INTO addons_pictures_relations (picture_id, addon_id) VALUES ($1,$2)
        `,
        [picture, Number(addon)],
      );
    }

    return createResponse();
  }

  async function accept() {
    const Data = z
      .object({
        picture: z.number(),
        aircraft: z.number(),
        aircraftReg: z.string().max(10, {
          message:
            'Aircraft registration number must be 10 or less characters long',
        }),
        airline: z.number().optional(),
        departure: z.number().optional(),
        arrival: z.number().optional(),
        flightNumber: z.string().max(8, {
          message: 'Flight number must be 8 or less characters long',
        }),
        callsign: z
          .string()
          .max(10, { message: 'Callsign must be 10 or less characters long' }),
        blockTime: z.string().regex(/^[0-9]{4}$/, {
          message: 'Block time must be exactly 4 digits long (0-9)',
        }),
        locationType: z.enum(
          locationTypes.map((item) => item.value),
          { message: 'Location type is incorrect' },
        ),
        locationAirport: z.number().nullish(),
        customLocation: z
          .string()
          .max(100, { message: 'Location must be 100 or less characters long' })
          .nullish(),
        addons: z.array(z.number()),
        description: z.string().max(1000, {
          message: 'Description must be 1000 or less characters long',
        }),
      })
      .superRefine((data, ctx) => {
        if (data.locationType === 'cruise') {
          if (data.customLocation == null) {
            ctx.addIssue({
              code: 'custom',
              message: 'Custom location is required',
              path: ['customLocation'],
            });
          }
        } else {
          if (data.locationAirport == null) {
            ctx.addIssue({
              code: 'custom',
              message: 'Location airport is required',
              path: ['locationAirport'],
            });
          }
        }

        if (
          (data.departure && !data.arrival) ||
          (!data.departure && data.arrival)
        ) {
          const message =
            'Both departure and arrival must be provided together or neither should be present.';
          ctx.addIssue({
            code: 'custom',
            message,
            path: ['departure'],
          });
          ctx.addIssue({
            code: 'custom',
            message,
            path: ['arrival'],
          });
        }
      });

    const distance: number =
      departure && arrival
        ? await getDistanceBetweenAirports(departure, arrival)
        : 0;

    const validation = Data.safeParse({
      picture: picture,
      aircraft: aircraft,
      aircraftReg: aircraftReg,
      airline: airline,
      departure: departure,
      arrival: arrival,
      flightNumber: flightNumber,
      callsign: callsign,
      blockTime: blockTime,
      locationType: locationType,
      locationAirport: locationAirport,
      customLocation: customLocation,
      addons: addons,
      description: description,
      screenerNotes: screenerNotes,
    });

    if (!validation.success) {
      const { root, fieldErrors } = handleValidationError(
        validation.error,
        allowedFields,
      );
      return createErrorResponse(root, fieldErrors);
    }

    await client.query(
      `
      UPDATE pictures
      SET
        is_published = TRUE,
        moderation_status = null,
        moderation_message = 'accepted',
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

    // Accept submission in discord queue channel
    await axios
      .patch(
        `${process.env.DISCORD_SERVICE_BASE_URL}/discord/queue?id=${picture}&status=accepted`,
        null,
        {
          headers: {
            'X-API-KEY': process.env.DISCORD_SERVICE_KEY,
          },
        },
      )
      .then((response) => {
        console.log('Success:', response.data);
      })
      .catch((error) => {
        console.error('Error:', error);
      });

    // Add picture to discord feed
    await axios
      .post(
        `${process.env.DISCORD_SERVICE_BASE_URL}/discord/feed?id=${picture}`,
        null,
        {
          headers: {
            'X-API-KEY': process.env.DISCORD_SERVICE_KEY,
          },
        },
      )
      .then((response) => {
        console.log('Success:', response.data);
      })
      .catch((error) => {
        console.error('Error:', error);
      });

    return createResponse();
  }

  async function reject() {
    const Data = z.object({
      picture: z.number(),
      screenerNotes: z.string().max(800, {
        message: 'Screener notes must be 800 or less characters long',
      }),
      rejectionReason: z
        .string()
        .min(2, {
          message: 'Rejection reason must be at least 2 characters long',
        })
        .max(800, {
          message: 'Rejection reason must be 800 or less characters long',
        }),
    });

    const rejectValidation = Data.safeParse({
      picture: picture,
      screenerNotes: screenerNotes,
      rejectionReason: rejectionReason,
    });

    if (!rejectValidation.success) {
      const { root, fieldErrors } = handleValidationError(
        rejectValidation.error,
        allowedFields,
      );
      return createErrorResponse(root, fieldErrors);
    }

    await client.query(
      `UPDATE pictures SET moderation_status = 'rejected', moderation_message = $1, allow_appeals = true, moderation_responsible = $3 WHERE id = $2`,
      [rejectionReason, picture, user?.id],
    );

    // Reject submission in discord queue channel
    await axios
      .patch(
        `${process.env.DISCORD_SERVICE_BASE_URL}/discord/queue?id=${picture}&status=rejected`,
        null,
        {
          headers: {
            'X-API-KEY': process.env.DISCORD_SERVICE_KEY,
          },
        },
      )
      .then((response) => {
        console.log('Success:', response.data);
      })
      .catch((error) => {
        console.error('Error:', error);
      });

    return createResponse();
  }

  if (action === 'accept') {
    const res = await accept();
    if (!res.success) return res;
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
    return res;
  } else if (action === 'reject') {
    const res = await reject();
    await discordLogger(
      'Picture rejected',
      `[${user.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${user.username}) rejected [submission](${process.env.NEXT_PUBLIC_BASE_URL}/picture/preview/${pictureObject.preview_uuid}) by [${authorObject.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${authorObject.username})`,
    );
    // send user notification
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
    return res;
  } else if (action === 'edit') {
    return await edit();
  } else {
    return createErrorResponse('Incorrect action');
  }
}
