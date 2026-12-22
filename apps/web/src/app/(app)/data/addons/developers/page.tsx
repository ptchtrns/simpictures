import type { Metadata } from 'next';
import { connection } from 'next/server';
import { getAddonIndexByDeveloper } from '@/services/data/data.service';
import { DeveloperAddonTable } from '@/components/feature/data/AddonTables';

export const metadata: Metadata = {
  title: 'Addons by developer',
};

const Page = async () => {
  await connection();

  const groups = await getAddonIndexByDeveloper();

  return <DeveloperAddonTable groups={groups} />;
};

export default Page;
