import type { Metadata } from 'next';
import { connection } from 'next/server';
import { getAddonIndexByFlightsim } from '@/services/data/data.service';
import { FlightsimAddonTable } from '@/components/feature/data/AddonTables';
import { pageMetadata } from '@/lib/utils/pageMetadata';

export const metadata: Metadata = pageMetadata({
  title: 'Flight Simulator Addons',
  description:
    'Addons for Microsoft Flight Simulator, X-Plane, Prepar3D and other flight simulators, listed by simulator, with screenshots taken with them.',
  path: '/data/addons',
});

const Page = async () => {
  await connection();

  const groups = await getAddonIndexByFlightsim();

  return <FlightsimAddonTable groups={groups} />;
};

export default Page;
