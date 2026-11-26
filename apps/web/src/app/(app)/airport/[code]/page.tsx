import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import {
  getAddonRows,
  getAirportDetails,
  getAirportPictureSummary,
} from '@/services/data/data.service';
import { getMetar } from '@/services/data/metar.service';
import { getFlightsimOptions } from '@/services/moderation/catalog.service';
import Airport from '@/components/feature/airport/Airport';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  // Database managers only for now
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user))
    return { title: 'Airport not found' };

  const [error, airport] = await getAirportDetails(code);
  return { title: error ? 'Airport not found' : airport.name };
}

const Page = async ({ params }: { params: Promise<{ code: string }> }) => {
  const { code } = await params;
  // Database managers only for now, others get a 404
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user)) notFound();

  const [error, airport] = await getAirportDetails(code);
  if (error) notFound();

  // Only ICAO stations report METARs
  const icao = [airport.gpsCode, airport.ident].find((code) =>
    /^[A-Z]{4}$/.test(code ?? ''),
  );
  const [summary, addons, [, flightsims], [, metar]] = await Promise.all([
    getAirportPictureSummary(airport.id),
    getAddonRows(airport.addonIds),
    getFlightsimOptions(),
    icao && airport.type !== 'closed' ? getMetar(icao) : [null, null],
  ]);

  return (
    <Airport
      airport={airport}
      addons={addons}
      metar={metar}
      summary={summary}
      flightsims={flightsims ?? []}
    />
  );
};

export default Page;
