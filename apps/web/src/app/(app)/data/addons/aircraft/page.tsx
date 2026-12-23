import type { Metadata } from 'next';
import { connection } from 'next/server';
import { getAddonIndexByAircraftType } from '@/services/data/data.service';
import { AddonTable } from '@/components/feature/data/AddonTables';

export const metadata: Metadata = {
  title: 'Addons by aircraft',
};

const Page = async () => {
  await connection();

  const groups = await getAddonIndexByAircraftType();

  return <AddonTable groups={groups} />;
};

export default Page;
