import type { Metadata } from 'next';
import { connection } from 'next/server';
import { getAddonIndexByAirport } from '@/services/data/data.service';
import { AddonTable } from '@/components/feature/data/AddonTables';

export const metadata: Metadata = {
  title: 'Addons by airport',
};

const Page = async () => {
  await connection();

  const groups = await getAddonIndexByAirport();

  return <AddonTable groups={groups} />;
};

export default Page;
