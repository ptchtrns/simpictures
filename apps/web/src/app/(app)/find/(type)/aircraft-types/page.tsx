import { notFound } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import FindAircraftTypes from '@/components/feature/find/FindAircraftTypes';

// Database managers only for now.
const Page = async () => {
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user)) notFound();

  return <FindAircraftTypes />;
};

export default Page;
