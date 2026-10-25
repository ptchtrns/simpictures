import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import DeveloperForm from '@/components/feature/moderation/database/DeveloperForm';

export const metadata: Metadata = {
  title: 'Add a developer',
};

const Page = async () => {
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user)) {
    redirect('/auth/');
  }

  return <DeveloperForm />;
};

export default Page;
