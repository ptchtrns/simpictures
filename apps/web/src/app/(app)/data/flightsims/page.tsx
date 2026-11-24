import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import { getFlightsimIndex } from '@/services/data/data.service';
import { FlightsimTable } from '@/components/feature/data/FlightsimTable';

export const metadata: Metadata = {
  title: 'Flight simulators',
};

// Database managers only for now, others get a 404
const Page = async () => {
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user)) notFound();

  const flightsims = await getFlightsimIndex();

  return <FlightsimTable flightsims={flightsims} />;
};

export default Page;
