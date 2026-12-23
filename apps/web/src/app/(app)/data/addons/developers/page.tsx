import type { Metadata } from 'next';
import { connection } from 'next/server';
import { getAddonIndexByDeveloper } from '@/services/data/data.service';
import { DeveloperAddonTable } from '@/components/feature/data/AddonTables';
import { pageMetadata } from '@/lib/utils/pageMetadata';

export const metadata: Metadata = pageMetadata({
  title: 'Flight Simulator Addon Developers',
  description:
    'Developers of flight simulator addons and the aircraft, airports and other addons they made.',
  path: '/data/addons/developers',
});

const Page = async () => {
  await connection();

  const groups = await getAddonIndexByDeveloper();

  return <DeveloperAddonTable groups={groups} />;
};

export default Page;
