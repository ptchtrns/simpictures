import { sessionUserIsStaff } from '@/lib/utils/authPredicates';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { Metadata } from 'next';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: 'Moderation Panel',
};

const Page = async () => {
  const user = await getSessionUser();
  if (!sessionUserIsStaff(user)) {
    // if no user and no username in url
    redirect('/auth/');
  }

  return (
    <div>
      <h1 className="mb-6 mt-6 block">Hey, {user.username}!</h1>
      <p className="mb-4 mt-3 block">Welcome to the moderation panel.</p>
    </div>
  );
};

export default Page;
