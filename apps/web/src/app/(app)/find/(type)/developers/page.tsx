import { notFound } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import FindDevelopers from '@/components/feature/find/FindDevelopers';

// Database managers only for now.
const Page = async () => {
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user)) notFound();

  return <FindDevelopers />;
};

export default Page;
