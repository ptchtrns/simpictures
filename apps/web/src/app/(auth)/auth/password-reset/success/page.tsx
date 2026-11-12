import { faEnvelope } from '@fortawesome/free-solid-svg-icons';
import { Metadata } from 'next';
import AuthStatus from '@/components/feature/auth/AuthStatus';

export const metadata: Metadata = {
  title: 'E-mail sent',
};

const EmailSent = async () => {
  return (
    <AuthStatus
      backHref="/auth/"
      title="E-mail sent!"
      message="If an account exists with this e-mail, you will receive a link to reset your password. Please check your inbox."
      icon={faEnvelope}
    />
  );
};

export default EmailSent;
