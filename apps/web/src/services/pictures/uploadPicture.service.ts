import 'server-only';

import getDistanceBetweenAirports from '@/lib/utils/distance';
import pool from '@/lib/db/pool';
import { getSessionUser } from '@/services/auth/getSessionUser';
import discordLogger from '@/services/discordLogger.service';
import { ApiResponse } from '@/app/types/response';
import { sessionUserIsActive } from '@/lib/utils/authPredicates';
import { requestPresignedUrl } from '@/services/presignedUrl.service';
import { PictureUploadPayload } from '@/schemas/picture.schema';

export async function uploadPicture(payload: PictureUploadPayload) {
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
    return {
      message: 'Not enough permissions for this action.',
    } satisfies ApiResponse;
  }

  const { current, limit } = (
    await pool.query(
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
    return { message: 'Submission limit exceeded' } satisfies ApiResponse;
  }

  try {
    // Generate presigned URL for S3 upload (also validates crop ratio and checks upload log limit)
    let presignedUrlResult;
    try {
      presignedUrlResult = await requestPresignedUrl({
        imageMimeType,
        crop,
        imageType: 'picture',
      });
    } catch (err) {
      return {
        message: err instanceof Error ? err.message : 'Error uploading picture',
      } satisfies ApiResponse;
    }
    const { uuid: imageUuid, presignedUrl, fields } = presignedUrlResult;

    console.log(
      'A picture is being uploaded. To invoke image processing lambda function, you can use the following command:',
      `pnpm -- --filter image-process invoke --key pictures/v2/${imageUuid}.jpg`,
    );

    const distance: number =
      departure && arrival
        ? await getDistanceBetweenAirports(departure, arrival)
        : 0;

    const queryResult = await pool.query(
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
            aspect_ratio,
            license
          )
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23)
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
        license,
      ],
    );

    for (const addon of addons) {
      if (typeof addon === 'string')
        await pool.query(
          `INSERT INTO addons_pictures_relations (picture_id, addon_string) VALUES ($1, $2)`,
          [queryResult.rows[0]['id'], addon],
        );
      if (typeof addon === 'number')
        await pool.query(
          `INSERT INTO addons_pictures_relations (picture_id, addon_id) VALUES ($1, $2)`,
          [queryResult.rows[0]['id'], addon],
        );
    }

    await discordLogger(
      'New submission',
      `[${user.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${user.username}) submitted a [picture](${process.env.NEXT_PUBLIC_BASE_URL}/picture/preview/${queryResult.rows[0]['preview_uuid']})`,
    );

    return {
      data: {
        previewUuid: queryResult.rows[0]['preview_uuid'] as string,
        presignedUrl,
        fields,
      },
    } satisfies ApiResponse;
  } catch (err: unknown) {
    console.log(err);
    return { message: 'Unexpected error occured.' } satisfies ApiResponse;
  }
}
