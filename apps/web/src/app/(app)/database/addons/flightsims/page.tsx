import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import { getAddonIndexByFlightsim } from '@/services/data/data.service';
import { GroupedNameList } from '@/components/feature/database/NameList';

export const metadata: Metadata = {
  title: 'Addons by flight simulator',
};

// Database managers only for now, others get a 404
const Page = async () => {
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user)) notFound();

  const groups = await getAddonIndexByFlightsim();

  return <GroupedNameList groups={groups} hrefBase="/addon" />;
};

export default Page;
