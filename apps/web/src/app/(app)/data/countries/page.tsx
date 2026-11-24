import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import { getCountryIndex } from '@/services/data/data.service';
import { CountryTable } from '@/components/feature/data/CountryTable';

export const metadata: Metadata = {
  title: 'Countries',
};

// Database managers only for now, others get a 404
const Page = async () => {
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user)) notFound();

  const countries = await getCountryIndex();

  return <CountryTable countries={countries} />;
};

export default Page;
