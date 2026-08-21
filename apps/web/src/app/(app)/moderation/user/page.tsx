import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsAdmin } from '@/lib/utils/authPredicates';
import FindUserForm from '@/components/feature/moderation/FindUserForm';

export const metadata: Metadata = {
  title: 'Find a user',
};

const Page = async () => {
  const user = await getSessionUser();
  if (!sessionUserIsAdmin(user)) {
    redirect('/auth/');
  }

  return <FindUserForm />;
};

export default Page;
