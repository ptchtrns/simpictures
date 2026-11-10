import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import { getAirlineIndex } from '@/services/data/data.service';
import { NameList } from '@/components/feature/database/NameList';

export const metadata: Metadata = {
  title: 'Airlines',
};

// Database managers only for now, others get a 404
const Page = async () => {
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user)) notFound();

  const items = await getAirlineIndex();

  return <NameList items={items} hrefBase="/airline" />;
};

export default Page;
