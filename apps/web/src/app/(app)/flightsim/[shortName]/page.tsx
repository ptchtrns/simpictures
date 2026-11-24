import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import {
  getFlightsimDetails,
  getFlightsimPictureSummary,
} from '@/services/data/data.service';
import { getFlightsimOptions } from '@/services/moderation/catalog.service';
import Flightsim from '@/components/feature/flightsim/Flightsim';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ shortName: string }>;
}): Promise<Metadata> {
  const { shortName } = await params;
  // Database managers only for now
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user))
    return { title: 'Flight simulator not found' };

  const [error, flightsim] = await getFlightsimDetails(shortName);
  return { title: error ? 'Flight simulator not found' : flightsim.name };
}

const Page = async ({ params }: { params: Promise<{ shortName: string }> }) => {
  const { shortName } = await params;
  // Database managers only for now, others get a 404
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user)) notFound();

  const [error, flightsim] = await getFlightsimDetails(shortName);
  if (error) notFound();

  const [summary, [, flightsims]] = await Promise.all([
    getFlightsimPictureSummary(flightsim.id),
    getFlightsimOptions(),
  ]);

  return (
    <Flightsim
      flightsim={flightsim}
      summary={summary}
      flightsims={flightsims ?? []}
    />
  );
};

export default Page;
