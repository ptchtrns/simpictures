import type { Metadata } from 'next';
import { connection } from 'next/server';
import { getAirlineIndex } from '@/services/data/data.service';
import { AirlineTable } from '@/components/feature/data/AirlineTables';

export const metadata: Metadata = {
  title: 'Airlines',
};

const Page = async () => {
  await connection();

  const groups = await getAirlineIndex();

  return <AirlineTable groups={groups} />;
};

export default Page;
