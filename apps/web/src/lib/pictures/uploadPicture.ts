import 'server-only';

import getDistanceBetweenAirports from '@/lib/services/distance';
import { z } from 'zod';
import pgConnect from '@/lib/db/pgConnect';
import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import handleValidationError from '@/lib/utils/handleValidationError';
import discordLogger from '@/lib/services/discordLogger';
import axios from 'axios';
import {
  createErrorResponse,
  createResponse,
} from '@/lib/utils/createResponse';
import { locationTypes } from '@simpictures/shared';
import type { ImageType } from '@simpictures/shared';
import { Area } from 'react-easy-crop';
import { sessionUserIsActive } from '@/lib/services/auth/authPredicates';
import { requestPresignedUrl } from '@/lib/imageProcessing/requestPresignedUrl';

const allowedFields = [
  'image',
  'flightsim',
  'aircraftReg',
  'airline',
  'departure',
  'arrival',
  'aircraft',
  'flightNumber',
  'callsign',
  'blockTime',
  'locationType',
  'locationAirport',
  'customLocation',
  'addons',
  'description',
  'license',
] as const; // preserves string literal types

export type UploadPicturePayload = {
  imageMimeType: string;
  flightsim: number;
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
  addons: (string | number)[];
  description: string;
  license: 'CC BY-ND 4.0' | 'All Rights Reserved';
  crop: Area;
  ratio: number;
  aspectRatio: string;
};

export async function uploadPicture(payload: UploadPicturePayload) {
  const {
    imageMimeType,
    flightsim,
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
    license,
    aspectRatio,
    crop,
  } = payload;

  const user = await getSessionUser();

  if (!sessionUserIsActive(user)) {
    return createErrorResponse('Not enough permissions for this action.');
  }

  const client = await pgConnect();

  const { current, limit } = (
    await client.query(
      `
      SELECT
      COUNT(p.id) AS current,
      u.submissions_limit AS limit
      FROM users u
      LEFT JOIN pictures p
      ON p.user_id = u.id
      AND p.is_published = FALSE
      AND p.moderation_status IS NULL
      WHERE u.id = $1
      GROUP BY u.submissions_limit;
    `,
      [user.id],
    )
  ).rows[0];

  if (current >= limit) {
    return createErrorResponse('Submission limit exceeded');
  }

  try {
    const Data = z
      .object({
        flightsim: z.number(),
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
        license: z.enum(['All Rights Reserved', 'CC BY-ND 4.0'], {
          message: 'Please choose a license',
        }),
        crop: z
          .object({
            width: z.number().positive(),
            height: z.number().positive(),
            x: z.number().nonnegative(),
            y: z.number().nonnegative(),
          })
          .refine(
            (crop) =>
              [16 / 9, 16 / 10, 3 / 2].some(
                (r) => Math.abs(crop.width / crop.height - r) < 0.01,
              ),
            { message: 'Crop ratio is not allowed.' },
          ),
        imageMimeType: z.enum(['image/jpeg', 'image/png'], {
          message: 'Only JPG and PNG files are allowed',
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
      flightsim: flightsim,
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
      license: license,
      crop: crop,
      imageMimeType: imageMimeType,
    });

    if (!validation.success) {
      const { root, fieldErrors } = handleValidationError(
        validation.error,
        allowedFields,
      );
      return createErrorResponse(root, fieldErrors);
    }
    
    // Generate presigned URL for S3 upload (also validates crop ratio and checks upload log limit)
    let presignedUrlResult;
    try {
      presignedUrlResult = await requestPresignedUrl({
        imageMimeType,
        crop,
        imageType: 'picture',
      });
    } catch (err) {
      return createErrorResponse(err instanceof Error ? err.message : 'Error uploading picture');
    }
    const { uuid: imageUuid, presignedUrl, fields } = presignedUrlResult;

    console.log(
      'A picture is being uploaded. To invoke image optimization lambda function, you can use the following command:',
      `pnpm -- --filter image-process invoke --key pictures/v2/${imageUuid}.jpg`,
    );

    const distance: number =
      departure && arrival
        ? await getDistanceBetweenAirports(departure, arrival)
        : 0;

    const queryResult = await client.query(
      `
        INSERT INTO pictures (
            user_id,
            usage_outside,
            flightsim_id,
            callsign,
            location_string,
            location_airport_id,
            location_prefix,
            airline_id,
            airline_string,
            aircraft_id,
            aircraft_string,
            aircraft_registration,
            flight_time,
            flight_distance,
            flight_number,
            departure_airport_id,
            arrival_airport_id,
            image,
            description,
            storage_version,
            moderation_status,
            aspect_ratio
          )
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22)
          RETURNING id, preview_uuid
        `,
      [
        user.id,
        license === 'CC BY-ND 4.0',
        flightsim,
        callsign,
        customLocation,
        locationAirport,
        locationType,
        typeof airline === 'number' ? airline : null,
        typeof airline === 'string' ? airline : null,
        typeof aircraft === 'number' ? aircraft : null,
        typeof aircraft === 'string' ? aircraft : null,
        aircraftReg,
        blockTime,
        distance,
        flightNumber,
        departure,
        arrival,
        imageUuid,
        description,
        2,
        'processing',
        aspectRatio,
      ],
    );

    for (const addon of addons) {
      if (typeof addon === 'string')
        await client.query(
          `INSERT INTO addons_pictures_relations (picture_id, addon_string) VALUES ($1, $2)`,
          [queryResult.rows[0]['id'], addon],
        );
      if (typeof addon === 'number')
        await client.query(
          `INSERT INTO addons_pictures_relations (picture_id, addon_id) VALUES ($1, $2)`,
          [queryResult.rows[0]['id'], addon],
        );
    }

    await discordLogger(
      'New submission',
      `[${user.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${user.username}) submitted a [picture](${process.env.NEXT_PUBLIC_BASE_URL}/picture/preview/${queryResult.rows[0]['preview_uuid']})`,
    );

    // Add submission to queue channel in discord
    await axios
      .post(
        `${process.env.DISCORD_SERVICE_BASE_URL}/discord/queue?id=${queryResult.rows[0]['id']}`,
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

    return createResponse({
      previewUuid: queryResult.rows[0]['preview_uuid'] as string,
      presignedUrl,
      fields,
    });
  } catch (err: unknown) {
    console.log(err);
    return createErrorResponse('Unexpected error occured.');
  }
}
