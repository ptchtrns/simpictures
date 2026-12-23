import type { Metadata } from 'next';
import { connection } from 'next/server';
import { getAirlineIndexByCountry } from '@/services/data/data.service';
import { CountryAirlineTable } from '@/components/feature/data/AirlineTables';

export const metadata: Metadata = {
  title: 'Airlines by country',
};

const Page = async () => {
  await connection();

  const groups = await getAirlineIndexByCountry();

  return <CountryAirlineTable groups={groups} />;
};

export default Page;
