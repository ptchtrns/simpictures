import type { Metadata } from 'next';
import { connection } from 'next/server';
import { getAddonIndexByFlightsim } from '@/services/data/data.service';
import { FlightsimAddonTable } from '@/components/feature/data/AddonTables';

export const metadata: Metadata = {
  title: 'Addons',
};

const Page = async () => {
  await connection();

  const groups = await getAddonIndexByFlightsim();

  return <FlightsimAddonTable groups={groups} />;
};

export default Page;
