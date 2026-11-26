import 'server-only';
import { cacheLife } from 'next/cache';
import { err, ok } from '@/lib/utils/result';

export type Metar = {
  raw: string;
  // When it was observed, in milliseconds
  observedAt: number;
};

const METAR_URL = 'https://aviationweather.gov/api/data/metar';
const TIMEOUT_MS = 5000;

/* Latest METAR of the station by ICAO code, from aviationweather.gov. */
export const getMetar = async (icao: string) => {
  'use cache';
  // Stations report every 30 or 60 minutes
  cacheLife('metar');

  try {
    const response = await fetch(
      `${METAR_URL}?ids=${encodeURIComponent(icao)}&format=json`,
      { signal: AbortSignal.timeout(TIMEOUT_MS) },
    );
    // 204 for stations without a METAR
    if (response.status !== 200) {
      return err({ reason: 'MetarNotFound' as const });
    }
    const [metar] = (await response.json()) as {
      rawOb?: string;
      obsTime?: number;
    }[];
    if (!metar?.rawOb || !metar.obsTime) {
      return err({ reason: 'MetarNotFound' as const });
    }
    return ok<Metar>({ raw: metar.rawOb, observedAt: metar.obsTime * 1000 });
  } catch {
    return err({ reason: 'MetarUnavailable' as const });
  }
};
