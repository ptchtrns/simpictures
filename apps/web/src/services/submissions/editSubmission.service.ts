import 'server-only';

import pool from '@/lib/db/pool';
import { getSessionUser } from '@/services/auth/getSessionUser';
import handleValidationError from '@/lib/utils/handleValidationError';
import { ApiResponse } from '@/app/types/response';
import { sessionUserIsModerator } from '@/lib/utils/authPredicates';
import { editSchema } from '@/schemas/picture.schema';

export type EditSubmissionPayload = {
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

export default async function editSubmission(payload: EditSubmissionPayload) {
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
    await pool.query(`SELECT id FROM pictures WHERE id = $1`, [picture])
  ).rows[0];
  if (!pictureObject) {
    return { message: 'Picture not found' } satisfies ApiResponse;
  }

  const validation = editSchema.safeParse({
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

  await pool.query(
    `DELETE FROM addons_pictures_relations WHERE picture_id = $1`,
    [picture],
  );
  for (const addon of addons) {
    await pool.query(
      `INSERT INTO addons_pictures_relations (picture_id, addon_id) VALUES ($1,$2)`,
      [picture, Number(addon)],
    );
  }

  return {} satisfies ApiResponse;
}
