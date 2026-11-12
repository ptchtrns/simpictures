import { redirect } from 'next/navigation';
import NewPasswordForm from '@/components/feature/auth/ResetPasswordForm';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Set new password',
};

interface HomeProps {
  searchParams: Promise<{
    resetKey: string | null;
    email: string | null;
  }>;
}

/*
 * Open to signed-in users too: accounts created with Google set their first
 * password from settings through this link. The reset key authorizes it, and
 * the reset signs out every session.
 */
const Page = async ({ searchParams }: HomeProps) => {
  const resetKey: string = (await searchParams).resetKey ?? '';

  const email: string = (await searchParams).email ?? '';

  if (resetKey === '' || email === '') {
    redirect('/auth');
  }

  return <NewPasswordForm email={email} resetKey={resetKey} />;
};

export default Page;
