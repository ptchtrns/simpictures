import SignInForm from '@/components/feature/auth/SignInForm';
import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import { getSessionUser } from '@/services/auth/getSessionUser';

export const metadata: Metadata = {
  title: 'Log in',
};

export default async function SignInPage() {
  const user = await getSessionUser();

  if (user) {
    redirect('/member');
  }

  return <SignInForm />;
}
