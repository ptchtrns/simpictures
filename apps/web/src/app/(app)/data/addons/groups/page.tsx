import type { Metadata } from 'next';
import { connection } from 'next/server';
import { getAddonIndexByGroup } from '@/services/data/data.service';
import { AddonTable } from '@/components/feature/data/AddonTables';

export const metadata: Metadata = {
  title: 'Addons by group',
};

const Page = async () => {
  await connection();

  const groups = await getAddonIndexByGroup();

  return <AddonTable groups={groups} />;
};

export default Page;
