import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsAdmin } from '@/lib/utils/authPredicates';
import Reports from '@/components/feature/moderation/Reports';

export const metadata: Metadata = {
  title: 'Reports & requests',
};

const Page = async () => {
  const user = await getSessionUser();
  if (!sessionUserIsAdmin(user)) {
    redirect('/auth/');
  }

  return <Reports />;
};

export default Page;
