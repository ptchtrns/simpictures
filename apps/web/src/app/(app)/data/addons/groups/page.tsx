import type { Metadata } from 'next';
import { connection } from 'next/server';
import { getAddonIndexByGroup } from '@/services/data/data.service';
import { AddonTable } from '@/components/feature/data/AddonTables';
import { pageMetadata } from '@/lib/utils/pageMetadata';

export const metadata: Metadata = pageMetadata({
  title: 'Flight Simulator Addons by Group',
  description:
    'Flight simulator addons that belong together, in families, series and bundles.',
  path: '/data/addons/groups',
});

const Page = async () => {
  await connection();

  const groups = await getAddonIndexByGroup();

  return <AddonTable groups={groups} />;
};

export default Page;
