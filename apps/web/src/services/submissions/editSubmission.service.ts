import 'server-only';

import pool from '@/lib/db/pool';
import { ok, err } from '@/lib/utils/result';
import type { EditSubmissionPayload } from '@/schemas/picture.schema';
import type SessionUser from '@/types/SessionUser';

export default async function editSubmission(
  payload: EditSubmissionPayload,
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
    addons,
    description,
    screenerNotes,
  } = payload;

  const pictureObject = (
    await pool.query(`SELECT id FROM pictures WHERE id = $1`, [picture])
  ).rows[0];
  if (!pictureObject) return err({ reason: 'PictureNotFound' as const });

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

  return ok(undefined);
}
