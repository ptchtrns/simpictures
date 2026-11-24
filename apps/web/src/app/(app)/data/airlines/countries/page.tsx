import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import { getAirlineIndexByCountry } from '@/services/data/data.service';
import { CountryAirlineTable } from '@/components/feature/data/AirlineTables';

export const metadata: Metadata = {
  title: 'Airlines by country',
};

// Database managers only for now, others get a 404
const Page = async () => {
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user)) notFound();

  const groups = await getAirlineIndexByCountry();

  return <CountryAirlineTable groups={groups} />;
};

export default Page;
