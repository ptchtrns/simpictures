import SignUpForm from '@/components/feature/auth/SignUpForm';
import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import { getSessionUser } from '@/services/auth/getSessionUser';

export const metadata: Metadata = {
  title: 'Sign up',
};

export default async function SignInPage() {
  const user = await getSessionUser();

  if (user) {
    redirect('/member');
  }

  return <SignUpForm />;
}
