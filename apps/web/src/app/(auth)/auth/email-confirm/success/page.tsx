import { faEnvelope } from '@fortawesome/free-solid-svg-icons';
import { Metadata } from 'next';
import AuthStatus from '@/components/feature/auth/AuthStatus';

export const metadata: Metadata = {
  title: 'E-mail verified',
};

const EmailSent = async () => {
  return (
    <AuthStatus
      title="E-mail verified!"
      message="You can now use your account"
      icon={faEnvelope}
      action={{ href: '/auth/sign-in', text: 'Continue' }}
    />
  );
};

export default EmailSent;
