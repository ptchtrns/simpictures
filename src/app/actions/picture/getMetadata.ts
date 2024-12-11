"use server";

import pgConnect from "@/lib/pgConnect";

/**
 *
 * @param name Name or code of a plane, user's input
 * @param flightsim Flightsim code
 * @returns array of plane objects from the database
 */

export async function getFlightsims(input: string) {
  const client = await pgConnect();
  const flightsims = (
    await client.query(
      `SELECT
      fs.id, fs.name, COUNT(p.id) AS picture_count
      FROM flightsims fs
      LEFT JOIN pictures p ON fs.id = p.flightsim_id
      WHERE name ILIKE '%' || $1 || '%' OR short_name ILIKE '%' || $1 || '%'
      GROUP BY fs.id, fs.name
      ORDER BY picture_count DESC
      LIMIT 15`,
      [input],
    )
  ).rows;
  return JSON.stringify(flightsims);
}

export async function getFlightsimById(input: string) {
  const client = await pgConnect();
  const flightsim = (
    await client.query(`SELECT id, name FROM flightsims WHERE id = $1`, [input])
  ).rows[0];
  return JSON.stringify(flightsim);
}

export async function getAircraft(input: string, flightsim: string) {
  if (!flightsim) return JSON.stringify([]);
  const client = await pgConnect();
  const aircraft = (
    await client.query(
      `
    SELECT a.id, a.name
    FROM aircraft a
    JOIN aircraft_flightsims_relations afr ON a.id = afr.aircraft_id
    WHERE (name ILIKE '%' || $1 || '%' OR code ILIKE '%' || $1 || '%') AND afr.flightsim_id = $2
    LIMIT 15
    `,
      [input, flightsim],
    )
  ).rows;
  return JSON.stringify(aircraft);
}

export async function getAircraftById(input: string) {
  const client = await pgConnect();
  const aircraft = (
    await client.query(`SELECT id, name, code FROM aircraft WHERE id = $1`, [
      input,
    ])
  ).rows[0];
  return JSON.stringify(aircraft);
}

export async function getAirlines(input: string) {
  const client = await pgConnect();
  const airlines = (
    await client.query(
      `SELECT id, name FROM airlines WHERE name ILIKE '%' || $1 || '%' OR icao ILIKE '%' || $1 || '%' OR iata ILIKE '%' || $1 || '%' LIMIT 15`,
      [input],
    )
  ).rows;
  return JSON.stringify(airlines);
}

export async function getAirlineById(input: string) {
  const client = await pgConnect();
  const airline = (
    await client.query(
      `SELECT id, name, icao, iata, callsign FROM airlines WHERE id = $1`,
      [input],
    )
  ).rows[0];
  return JSON.stringify(airline);
}

export async function getAirports(input: string) {
  if (!input) return JSON.stringify([]);
  const client = await pgConnect();
  const airports = (
    await client.query(
      `
    SELECT id, name, gps_code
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
    LIMIT 15
    `,
      [input],
    )
  ).rows;
  return JSON.stringify(airports);
}

export async function getAirportByICAO(input: string) {
  const client = await pgConnect();
  const airport = (
    await client.query(
      `SELECT id, name, gps_code FROM airports WHERE gps_code = UPPER($1) AND length(gps_code) = 4`,
      [input],
    )
  ).rows[0];
  return JSON.stringify(airport);
}

export async function getAirportById(input: number) {
  const client = await pgConnect();
  const airport = (
    await client.query(
      `SELECT id, name, gps_code FROM airports WHERE id = $1`,
      [input],
    )
  ).rows[0];
  return JSON.stringify(airport);
}

export async function getAddons(input: string, flightsim: string) {
  if (!flightsim) return JSON.stringify([]);
  const client = await pgConnect();
  const addons = (
    await client.query(
      `
    SELECT a.id, a.name
    FROM addons a
    JOIN addons_flightsims_relations afr ON a.id = afr.addon_id
    LEFT JOIN addons_airports_relations aar ON a.id = aar.addon_id
    LEFT JOIN airports ap ON aar.airport_id = ap.id
    WHERE (a.name ILIKE '%' || $1 || '%' OR ap.gps_code ILIKE '%' || $1 || '%') AND afr.flightsim_id = $2
    GROUP BY a.id, a.name
    LIMIT 15
    `,
      [input, flightsim],
    )
  ).rows;
  return JSON.stringify(addons);
}

export async function getAddonById(input: string) {
  const client = await pgConnect();
  const addon = (
    await client.query(`SELECT id, name FROM addons WHERE id = $1`, [input])
  ).rows[0];
  return JSON.stringify(addon);
}
