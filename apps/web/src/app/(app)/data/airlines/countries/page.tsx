import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import { pageParamSchema } from '@/schemas/dataPage.schema';
import { getAirlineIndexByCountry } from '@/services/data/data.service';
import { CountryAirlineTable } from '@/components/feature/data/AirlineTables';

export const metadata: Metadata = {
  title: 'Airlines by country',
};

// Database managers only for now, others get a 404
const Page = async ({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) => {
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user)) notFound();

  const { page } = await searchParams;
  const data = await getAirlineIndexByCountry(pageParamSchema.parse(page));

  return <CountryAirlineTable data={data} />;
};

export default Page;
