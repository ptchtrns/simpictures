import { getSessionUser } from '@/services/auth/getSessionUser';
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

const Page = async ({ searchParams }: HomeProps) => {
  const user = await getSessionUser();

  if (user) {
    redirect('/member');
  }

  const resetKey: string = (await searchParams).resetKey ?? '';

  const email: string = (await searchParams).email ?? '';

  if (resetKey === '' || email === '') {
    redirect('/auth');
  }

  return <NewPasswordForm email={email} resetKey={resetKey} />;
};

export default Page;
