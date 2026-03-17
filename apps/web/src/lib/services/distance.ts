import 'server-only';

import haversine from '@/lib/utils/haversine';
import pgConnect from '@/lib/db/pgConnect';

/**
 *
 * This function returns distance between two airports.
 *
 * @param icao1 Icao for the first airport
 * @param icao2 Icao for the second airport
 * @returns Distance in nautical miles
 */

export default async function getDistanceBetweenAirports(
  id1: number,
  id2: number,
) {
  const client = await pgConnect();
  try {
    const airport1 = (
      await client.query(
        `SELECT latitude_deg, longitude_deg FROM airports WHERE id = $1`,
        [id1],
      )
    ).rows[0];
    if (!airport1) throw new Error('Unable to find airport 1 in the database');
    const airport2 = (
      await client.query(
        `SELECT latitude_deg, longitude_deg FROM airports WHERE id = $1`,
        [id2],
      )
    ).rows[0];
    if (!airport2) throw new Error('Unable to find airport 2 in the database');
    return Number(
      haversine(
        airport1.latitude_deg,
        airport1.longitude_deg,
        airport2.latitude_deg,
        airport2.longitude_deg,
      ).toFixed(0),
    );
  } catch (error: unknown) {
    console.log('Unable to get such an airport from database: ', error);
    return 0;
  }
}
