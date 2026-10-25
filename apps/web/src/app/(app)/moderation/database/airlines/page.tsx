import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import AirlineForm from '@/components/feature/moderation/database/AirlineForm';

export const metadata: Metadata = {
  title: 'Add an airline',
};

const Page = async () => {
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user)) {
    redirect('/auth/');
  }

  return <AirlineForm />;
};

export default Page;
