import 'server-only';

import haversine from '@/lib/utils/haversine';
import { selectAirportCoordsById } from '@/db/queries/data';

export default async function getDistanceBetweenAirports(
  id1: number,
  id2: number,
) {
  try {
    const airport1 = await selectAirportCoordsById(id1);
    if (!airport1) throw new Error('Unable to find airport 1 in the database');
    const airport2 = await selectAirportCoordsById(id2);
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
