import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsStaff } from '@/lib/utils/authPredicates';
import { selectStaffCount } from '@/db/queries/users';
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

  const totalStaff = await selectStaffCount();

  return <Highlights totalStaff={totalStaff} />;
};

export default Page;
