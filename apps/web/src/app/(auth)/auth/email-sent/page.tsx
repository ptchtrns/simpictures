import { faEnvelope } from '@fortawesome/free-solid-svg-icons';
import { Metadata } from 'next';
import AuthStatus from '@/components/feature/auth/AuthStatus';

export const metadata: Metadata = {
  title: 'Check your e-mail',
};

const EmailSent = async () => {
  return (
    <AuthStatus
      title="Please confirm your e-mail"
      message="Please check your inbox and follow the link provided for verification."
      icon={faEnvelope}
      action={{ href: '/member', text: 'Continue' }}
    />
  );
};

export default EmailSent;
