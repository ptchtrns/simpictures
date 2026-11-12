import { faKey } from '@fortawesome/free-solid-svg-icons';
import { Metadata } from 'next';
import AuthStatus from '@/components/feature/auth/AuthStatus';

export const metadata: Metadata = {
  title: 'Password changed',
};

const PasswordIsSet = async () => {
  return (
    <AuthStatus
      backHref="/auth/"
      title="New password is set!"
      message="You can now use your account"
      icon={faKey}
      action={{ href: '/auth/sign-in', text: 'Continue' }}
    />
  );
};

export default PasswordIsSet;
