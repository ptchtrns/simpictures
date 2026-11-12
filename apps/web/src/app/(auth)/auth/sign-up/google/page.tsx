import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import GoogleSignUpForm from '@/components/feature/auth/GoogleSignUpForm';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { getAuthChallenge } from '@/services/auth/authChallenge.service';

export const metadata: Metadata = {
  title: 'Sign up with Google',
};

const GoogleSignUpPage = async () => {
  if (await getSessionUser()) redirect('/member');

  const challenge = await getAuthChallenge('google_sign_up');
  if (!challenge) redirect('/auth');

  const { email } = challenge.data;
  // Starting point only, the user can change it before confirming.
  const suggestedUsername = email
    .split('@')[0]
    .replace(/[^a-zA-Z0-9_]/g, '')
    .slice(0, 20);

  return (
    <GoogleSignUpForm email={email} suggestedUsername={suggestedUsername} />
  );
};

export default GoogleSignUpPage;
