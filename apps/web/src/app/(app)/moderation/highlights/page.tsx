import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsStaff } from '@/lib/utils/authPredicates';
import Highlights from '@/components/feature/moderation/Highlights';

export const metadata: Metadata = {
  title: 'Highlights',
};

const Page = async () => {
  const user = await getSessionUser();
  if (!sessionUserIsStaff(user)) {
    // if no user and no username in url
    redirect('/auth/');
  }

  return <Highlights />;
};

export default Page;
