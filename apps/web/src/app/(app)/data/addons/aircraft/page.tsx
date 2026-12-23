import type { Metadata } from 'next';
import { connection } from 'next/server';
import { getAddonIndexByAircraftType } from '@/services/data/data.service';
import { AddonTable } from '@/components/feature/data/AddonTables';
import { pageMetadata } from '@/lib/utils/pageMetadata';

export const metadata: Metadata = pageMetadata({
  title: 'Flight Simulator Addons by Aircraft',
  description:
    'Aircraft addons for flight simulators, listed by aircraft type, with screenshots taken with them.',
  path: '/data/addons/aircraft',
});

const Page = async () => {
  await connection();

  const groups = await getAddonIndexByAircraftType();

  return <AddonTable groups={groups} />;
};

export default Page;
