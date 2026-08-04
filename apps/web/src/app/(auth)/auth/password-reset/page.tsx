import ResetLinkForm from '@/components/feature/auth/ResetLinkForm';
import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import { getSessionUser } from '@/services/auth/getSessionUser';

export const metadata: Metadata = {
  title: 'Password reset',
};

const Page = async () => {
  const user = await getSessionUser();

  if (user) {
    redirect('/member');
  }

  return <ResetLinkForm />;
};

export default Page;
