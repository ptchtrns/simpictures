import ResetLinkForm from '@/components/feature/auth/ResetLinkForm';
import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import { getSessionUser } from '@/services/auth/getSessionUser';

export const metadata: Metadata = {
  title: 'Password reset',
};

export default async function Page() {
  const user = await getSessionUser();

  if (user) {
    redirect('/member');
  }

  return <ResetLinkForm />;
}
