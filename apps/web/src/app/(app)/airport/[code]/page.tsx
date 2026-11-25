import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import {
  getAddonRows,
  getAirportDetails,
  getAirportPictureSummary,
} from '@/services/data/data.service';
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

  const [summary, addons, [, flightsims]] = await Promise.all([
    getAirportPictureSummary(airport.id),
    getAddonRows(airport.addonIds),
    getFlightsimOptions(),
  ]);

  return (
    <Airport
      airport={airport}
      addons={addons}
      summary={summary}
      flightsims={flightsims ?? []}
    />
  );
};

export default Page;
