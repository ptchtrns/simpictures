import SignUpForm from '@/components/feature/auth/SignUpForm';
import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import { getSessionUser } from '@/services/auth/getSessionUser';

export const metadata: Metadata = {
  title: 'Sign up',
};

const SignInPage = async () => {
  const user = await getSessionUser();

  if (user) {
    redirect('/member');
  }

  return <SignUpForm />;
};

export default SignInPage;
