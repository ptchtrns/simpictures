import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import NotFound from '../not-found';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: 'No such user found',
  };
}

const Page = async () => {
  const user = await getSessionUser();
  if (user) {
    // if there is user and no username in url, redirect the user
    redirect('/member/' + user.username);
  } else {
    return <NotFound />;
  }
};

export default Page;
