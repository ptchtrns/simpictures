'use server';

import sharp from 'sharp';
import getDistanceBetweenAirports from '../../../../lib/services/distance';
import { encode } from 'blurhash';
import { z } from 'zod';
import pgConnect from '@/lib/db/pgConnect';
import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import handleValidationError from '@/lib/utils/handleValidationError';
import { analyzeImageForModeration } from '@/lib/imageProcessing/rekognitionControl';
import { headers } from 'next/headers';
import { requestInfo } from '@/lib/services/requestInfo';
import getAccentColor from '@/lib/imageProcessing/getAccentColor';
import discordLogger from '@/lib/services/discordLogger';
import axios from 'axios';
import {
  createErrorResponse,
  createResponse,
} from '@/lib/utils/createResponse';
import { s3Delete, s3Get, s3Upload } from '@/lib/imageProcessing/s3Operations';
import locationTypes from '@/constants/locationTypes';
import { getRatioInfo } from '@/constants/imageSizes';
import { Area } from 'react-easy-crop';
import { sessionUserIsActive } from '@/lib/services/auth/authPredicates';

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
  imageUuid: string;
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
};

export async function uploadPicture(payload: UploadPicturePayload) {
  const {
    imageUuid,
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
    crop,
    ratio,
  } = payload;
  const user = await getSessionUser();
  const { ip, location } = requestInfo(await headers());

  const client = await pgConnect();

  if (!sessionUserIsActive(user)) {
    return createErrorResponse('Not enough permissions for this action.');
  }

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
    await s3Delete('simpictures-temp', imageUuid);
    return createErrorResponse('Submission limit exceeded');
  }

  try {
    const Data = z
      .object({
        imageUuid: z.uuid(),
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
      imageUuid: imageUuid,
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
    });

    if (!validation.success) {
      await s3Delete('simpictures-temp', imageUuid);
      const { root, fieldErrors } = handleValidationError(
        validation.error,
        allowedFields,
      );
      return createErrorResponse(root, fieldErrors);
    }

    const distance: number =
      departure && arrival
        ? await getDistanceBetweenAirports(departure, arrival)
        : 0;

    const { buffer, s3Object } = await s3Get('simpictures-temp', imageUuid);

    const file = new File([new Uint8Array(buffer)], imageUuid, {
      type: s3Object.ContentType,
    });

    const ImageData = z.object({
      crop: z
        .object({
          width: z.number().positive(),
          height: z.number().positive(),
          x: z.number().nonnegative(),
          y: z.number().nonnegative(),
        })
        .refine(
          (crop) =>
            [64 / 27, 16 / 9, 16 / 10, 3 / 2].some(
              (r) => Math.abs(crop.width / crop.height - r) < 0.01,
            ),
          { message: 'Crop ratio is not allowed.' },
        ),
      ratio: z
        .number()
        .refine(
          (value) =>
            [64 / 27, 16 / 9, 16 / 10, 3 / 2].some(
              (r) => Math.abs(r - value) < 0.01,
            ),
          { message: 'Ratio must be one of the allowed formats.' },
        ),
      image: z
        .any()
        .refine(
          (file: File) => file?.size <= 16777216,
          `Max image size is 16MB.`,
        )
        .refine(
          (file: File) =>
            ['image/jpeg', 'image/jpg', 'image/png'].includes(file?.type),
          'Only .jpg, .jpeg and .png formats are supported.',
        )
        .refine(async (file: File) => {
          const arrayBuffer = await file.arrayBuffer();
          const uint8Array = new Uint8Array(arrayBuffer);

          // JPEG (SOI marker): FF D8
          // PNG (IHDR marker): 89 50 4E 47
          const jpegHeader = [0xff, 0xd8];
          const pngHeader = [0x89, 0x50, 0x4e, 0x47];

          const isJpeg = jpegHeader.every(
            (byte, index) => uint8Array[index] === byte,
          );
          const isPng = pngHeader.every(
            (byte, index) => uint8Array[index] === byte,
          );

          return isJpeg || isPng;
        }, 'The file does not match the expected image format.'),
    });

    const validateFile = await ImageData.safeParseAsync({
      crop: crop,
      ratio: ratio,
      image: file,
    });

    if (!validateFile.success) {
      await s3Delete('simpictures-temp', imageUuid);
      const message =
        validateFile.error.issues[0]?.message ?? 'Error uploading picture.';
      return createErrorResponse(message);
    }

    const ratioInfo = getRatioInfo(ratio);

    const watermarkFileResponse = await fetch(
      `https://d1ikoftgz8tdc3.cloudfront.net/__watermark.png`,
    );

    if (!watermarkFileResponse.ok) {
      throw new Error(`Failed to fetch watermark`);
    }

    const watermarkFileBuffer = await watermarkFileResponse.arrayBuffer();

    // Load the watermark image
    const watermark = await sharp(watermarkFileBuffer).metadata();

    // Define the desired proportion of the image that the watermark should occupy
    const watermarkProportion = 0.1; // 10% of the image width

    if (!watermark.width || !watermark.height) {
      throw new Error('Watermark image dimensions could not be determined.');
    }

    // Calculate the new size for the watermark
    const watermarkWidth = ratioInfo.sizes.full.width * watermarkProportion;
    const watermarkHeight =
      watermarkWidth * (watermark.height / watermark.width);

    // Resize and cache the watermark
    const resizedWatermark = await sharp(watermarkFileBuffer)
      .resize({
        width: Math.round(watermarkWidth),
        height: Math.round(watermarkHeight),
      })
      .toBuffer();

    // Define common image processing steps
    const processedImage = sharp(buffer)
      .rotate() // remove metadata
      .extract({
        left: crop.x,
        top: crop.y,
        width: crop.width,
        height: crop.height,
      })
      .resize({
        width: ratioInfo.sizes.full.width,
        height: ratioInfo.sizes.full.height,
        fit: 'cover',
      })
      .composite([{ input: resizedWatermark, gravity: 'southeast' }])
      .jpeg({ quality: 100 }); // convert to jpg

    // Create fileBufferForHash and fileBufferFullPicture in parallel
    const [fileBufferForHash, fileBufferFullPicture] = await Promise.all([
      processedImage
        .clone()
        .resize({
          width: ratioInfo.sizes.full.width / 4,
          height: ratioInfo.sizes.full.height / 4,
          fit: 'cover',
        })
        .raw()
        .ensureAlpha()
        .toBuffer(),
      processedImage.toBuffer(),
      s3Delete('simpictures-temp', imageUuid),
    ]);

    const inappropriateDetected = await analyzeImageForModeration(
      fileBufferFullPicture,
      { userId: user.id, username: user.username, ip, location },
    );

    const rekognitionIgnore = (
      await client.query(`SELECT rekognition_ignore FROM users WHERE id = $1`, [
        user.id,
      ])
    ).rows[0].rekognition_ignore;

    if (!rekognitionIgnore && inappropriateDetected) {
      return createErrorResponse(
        'Picture upload error, please contact support.',
      );
    }

    const accentColor = await getAccentColor(fileBufferFullPicture);

    // Create uint8ClampedArray and blurHash
    const uint8ClampedArray = new Uint8ClampedArray(fileBufferForHash);
    const blurHash = encode(
      uint8ClampedArray,
      ratioInfo.sizes.full.width / 4,
      ratioInfo.sizes.full.height / 4,
      4,
      4,
    );

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [s3Result, queryResult] = await Promise.all([
      s3Upload(
        'simpictures-media',
        `${imageUuid}.jpg`,
        fileBufferFullPicture,
        'image/jpeg',
      ), // add to simpictures-media
      client.query(
        `
        INSERT INTO pictures (
            user_id,
            aspect_ratio,
            preview_hash,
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
            is_published,
            inappropriate_detected,
            accent_color
          )
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24)
          RETURNING id, preview_uuid
        `,
        [
          user.id,
          ratioInfo.ratio,
          blurHash,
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
          false, // is_published
          inappropriateDetected,
          accentColor,
        ],
      ),
    ]);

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
        `${process.env.BACKEND_BASE_URL}/discord/queue?id=${queryResult.rows[0]['id']}`,
        null,
        {
          headers: {
            'X-API-KEY': process.env.BACKEND_INTERNAL_API_KEY,
          },
        },
      )
      .then((response) => {
        console.log('Success:', response.data);
      })
      .catch((error) => {
        console.error('Error:', error);
      });

    return createResponse({ previewUuid: queryResult.rows[0]['preview_uuid'] });
  } catch (err: unknown) {
    await s3Delete('simpictures-temp', imageUuid);
    console.log(err);
    return createErrorResponse('Unexpected error occured.');
  }
}
