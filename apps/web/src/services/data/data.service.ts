import 'server-only';

import pool from '@/lib/db/pool';
import { ok, err } from '@/lib/utils/result';

export async function searchAirports(q: string) {
  const airports = (
    await pool.query(
      `SELECT id, name, gps_code
       FROM airports
       WHERE (name ILIKE '%' || $1 || '%' OR gps_code = UPPER($1)) AND length(gps_code) = 4
       ORDER BY
         CASE
           WHEN $1 <> '' THEN CASE
             WHEN gps_code = UPPER($1) THEN 1
             ELSE 2
             END
           ELSE NULL
         END,
         name
       LIMIT 15`,
      [q],
    )
  ).rows;
  return ok(airports);
}

export async function getAirport(id: number) {
  const airport = (
    await pool.query(`SELECT id, name, gps_code FROM airports WHERE id = $1`, [
      id,
    ])
  ).rows[0];

  if (!airport) return err({ reason: 'AirportNotFound' as const });
  return ok(airport);
}

export async function searchAirlines(q: string) {
  const airlines = (
    await pool.query(
      `SELECT id, name FROM airlines
       WHERE name ILIKE '%' || $1 || '%' OR icao ILIKE '%' || $1 || '%' OR iata ILIKE '%' || $1 || '%'
       LIMIT 15`,
      [q],
    )
  ).rows;
  return ok(airlines);
}

export async function getAirline(id: number) {
  const airline = (
    await pool.query(
      `SELECT id, name, icao, iata, callsign FROM airlines WHERE id = $1`,
      [id],
    )
  ).rows[0];

  if (!airline) return err({ reason: 'AirlineNotFound' as const });
  return ok(airline);
}

export async function searchAircraft(q: string, flightsimId: number) {
  const aircraft = (
    await pool.query(
      `SELECT a.id, a.name
       FROM aircraft a
       JOIN aircraft_flightsims_relations afr ON a.id = afr.aircraft_id
       WHERE (name ILIKE '%' || $1 || '%' OR code ILIKE '%' || $1 || '%') AND afr.flightsim_id = $2
       LIMIT 15`,
      [q, flightsimId],
    )
  ).rows;
  return ok(aircraft);
}

export async function getAircraft(id: number) {
  const aircraft = (
    await pool.query(`SELECT id, name, code FROM aircraft WHERE id = $1`, [id])
  ).rows[0];

  if (!aircraft) return err({ reason: 'AircraftNotFound' as const });
  return ok(aircraft);
}

export async function searchAddons(q: string, flightsimId: number) {
  const addons = (
    await pool.query(
      `SELECT a.id, a.name
       FROM addons a
       JOIN addons_flightsims_relations afr ON a.id = afr.addon_id
       LEFT JOIN addons_airports_relations aar ON a.id = aar.addon_id
       LEFT JOIN airports ap ON aar.airport_id = ap.id
       WHERE (a.name ILIKE '%' || $1 || '%' OR ap.gps_code ILIKE '%' || $1 || '%') AND afr.flightsim_id = $2
       GROUP BY a.id, a.name
       LIMIT 15`,
      [q, flightsimId],
    )
  ).rows;
  return ok(addons);
}

export async function getAddon(id: number) {
  const addon = (
    await pool.query(`SELECT id, name FROM addons WHERE id = $1`, [id])
  ).rows[0];

  if (!addon) return err({ reason: 'AddonNotFound' as const });
  return ok(addon);
}

export async function searchFlightsims(q: string) {
  const flightsims = (
    await pool.query(
      `SELECT fs.id, fs.name, COUNT(p.id) AS picture_count
       FROM flightsims fs
       LEFT JOIN pictures p ON fs.id = p.flightsim_id
       WHERE name ILIKE '%' || $1 || '%' OR short_name ILIKE '%' || $1 || '%'
       GROUP BY fs.id, fs.name
       ORDER BY picture_count DESC
       LIMIT 15`,
      [q],
    )
  ).rows;
  return ok(flightsims);
}

export async function getFlightsim(id: number) {
  const flightsim = (
    await pool.query(`SELECT id, name FROM flightsims WHERE id = $1`, [id])
  ).rows[0];

  if (!flightsim) return err({ reason: 'FlightsimNotFound' as const });
  return ok(flightsim);
}
