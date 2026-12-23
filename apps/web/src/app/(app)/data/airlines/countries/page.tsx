import type { Metadata } from 'next';
import { connection } from 'next/server';
import { getAirlineIndexByCountry } from '@/services/data/data.service';
import { CountryAirlineTable } from '@/components/feature/data/AirlineTables';
import { pageMetadata } from '@/lib/utils/pageMetadata';

export const metadata: Metadata = pageMetadata({
  title: 'Airlines by Country',
  description:
    'Airlines and their ICAO and IATA codes listed by country, with flight simulator screenshots of their aircraft.',
  path: '/data/airlines/countries',
});

const Page = async () => {
  await connection();

  const groups = await getAirlineIndexByCountry();

  return <CountryAirlineTable groups={groups} />;
};

export default Page;
