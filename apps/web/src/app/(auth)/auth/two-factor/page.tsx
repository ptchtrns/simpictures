import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import TwoFactorForm from '@/components/feature/auth/TwoFactorForm';
import { getAuthChallenge } from '@/services/auth/authChallenge.service';

export const metadata: Metadata = {
  title: 'Two-factor authentication',
};

const TwoFactorPage = async () => {
  if (!(await getAuthChallenge('two_factor'))) redirect('/auth/sign-in');

  return <TwoFactorForm />;
};

export default TwoFactorPage;
