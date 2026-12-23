import type { Metadata } from 'next';
import { connection } from 'next/server';
import { getAirlineIndex } from '@/services/data/data.service';
import { AirlineTable } from '@/components/feature/data/AirlineTables';
import { pageMetadata } from '@/lib/utils/pageMetadata';

export const metadata: Metadata = pageMetadata({
  title: 'Airlines A to Z',
  description:
    'Airlines and their ICAO and IATA codes from A to Z, with flight simulator screenshots of their aircraft.',
  path: '/data/airlines',
});

const Page = async () => {
  await connection();

  const groups = await getAirlineIndex();

  return <AirlineTable groups={groups} />;
};

export default Page;
