import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import { getAddonIndexByAircraftType } from '@/services/data/data.service';
import { AddonTable } from '@/components/feature/data/AddonTables';

export const metadata: Metadata = {
  title: 'Addons by aircraft',
};

// Database managers only for now, others get a 404
const Page = async () => {
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user)) notFound();

  const groups = await getAddonIndexByAircraftType();

  return <AddonTable groups={groups} />;
};

export default Page;
