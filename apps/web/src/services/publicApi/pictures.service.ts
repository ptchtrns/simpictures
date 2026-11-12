import 'server-only';

import { generatePictureUrl, getPictureTitle } from '@simpictures/shared';
import { ok, err } from '@/lib/utils/result';
import { getConfig } from '@/lib/config';
import { selectAircraftTypeNames } from '@/db/queries/data';
import {
  fetchPictures,
  type PicturesFilter,
} from '@/services/pictures/getPictures.service';
import {
  PUBLIC_API_PICTURE_COUNT,
  type PublicPicture,
} from '@/schemas/publicApi.schema';

const CC_BY_ND = 'CC BY-ND 4.0' as const;
const CC_BY_ND_URL = 'https://creativecommons.org/licenses/by-nd/4.0/';

/*
 * Latest published pictures of an airframe. Only the Aircraft category,
 * details and other shots of the aircraft are left out.
 */
export function getPublicAircraftPictures(registration: string) {
  return getPublicPictures({
    category: 'aircraft',
    aircraftRegistration: registration,
  });
}

// Latest published Airport category pictures of an airport, ground handling
// shots are about the aircraft and vehicles rather than the airport.
export function getPublicAirportPictures(icao: string) {
  return getPublicPictures({
    category: 'airport',
    excludedSubcategories: ['ground_handling'],
    locationAirportIcao: icao,
  });
}

/*
 * Fetched as an anonymous viewer whatever the caller's session, so responses
 * are identical for everyone and safe to cache on the CDN.
 */
async function getPublicPictures(filter: Omit<PicturesFilter, 'status'>) {
  const [configError, config] = getConfig();
  if (configError) return err({ reason: 'Config' as const });
  const baseUrl = config.NEXT_PUBLIC_BASE_URL;

  const { rows } = await fetchPictures({
    filter: { ...filter, status: 'published' },
    sortBy: 'acceptedAt',
    limit: PUBLIC_API_PICTURE_COUNT,
    user: null,
  });

  // Looked up for this page only, feeds elsewhere don't need type names
  const typeNames = await selectAircraftTypeNames([
    ...new Set(rows.flatMap((row) => row.aircraftCode ?? [])),
  ]);

  const pictures = rows.flatMap((row) => {
    const username = row.userUsername;
    if (!row.image || !username) return [];

    // Accepted pictures always have a license, older rows without one are
    // treated as the more restrictive choice.
    const isCcByNd = row.license === CC_BY_ND;

    return {
      id: row.id,
      url: `${baseUrl}/picture/${row.id}`,
      title: getPictureTitle({ ...row, username }),
      image: {
        full: generatePictureUrl(row.storageVersion, row.image, 'full'),
        small: generatePictureUrl(row.storageVersion, row.image, 'small'),
      },
      aspectRatio: row.aspectRatio,
      registration: row.aircraftRegistration,
      aircraft: {
        name: row.aircraftCode
          ? (typeNames.get(row.aircraftCode) ?? null)
          : null,
        typeDesignator: row.aircraftCode,
      },
      airport: {
        icao: row.locationAirportIcao,
        name: row.locationAirportName,
      },
      airline: row.airlineName,
      flightsim: row.flightsimName,
      author: {
        username,
        url: `${baseUrl}/member/${username}`,
      },
      license: {
        name: isCcByNd ? CC_BY_ND : ('All Rights Reserved' as const),
        url: isCcByNd ? CC_BY_ND_URL : null,
      },
      attribution: isCcByNd
        ? `Picture by ${username} on SimPictures, licensed under ${CC_BY_ND}`
        : `Picture by ${username} on SimPictures, all rights reserved`,
      publishedAt: new Date(row.acceptedAt ?? row.createdAt).toISOString(),
    } satisfies PublicPicture;
  });

  return ok(pictures);
}
