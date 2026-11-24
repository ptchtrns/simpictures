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
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const id = Number((await params).id);
  // Database managers only for now
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user) || !Number.isSafeInteger(id))
    return { title: 'Flight simulator not found' };

  const [error, flightsim] = await getFlightsimDetails(id);
  return { title: error ? 'Flight simulator not found' : flightsim.name };
}

const Page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const id = Number((await params).id);
  // Database managers only for now, others get a 404
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user) || !Number.isSafeInteger(id))
    notFound();

  const [error, flightsim] = await getFlightsimDetails(id);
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
