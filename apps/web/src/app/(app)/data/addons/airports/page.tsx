import type { Metadata } from 'next';
import { connection } from 'next/server';
import { getAddonIndexByAirport } from '@/services/data/data.service';
import { AddonTable } from '@/components/feature/data/AddonTables';
import { pageMetadata } from '@/lib/utils/pageMetadata';

export const metadata: Metadata = pageMetadata({
  title: 'Flight Simulator Airport Addons',
  description:
    'Airport sceneries for flight simulators, listed by airport, with screenshots taken with them.',
  path: '/data/addons/airports',
});

const Page = async () => {
  await connection();

  const groups = await getAddonIndexByAirport();

  return <AddonTable groups={groups} />;
};

export default Page;
