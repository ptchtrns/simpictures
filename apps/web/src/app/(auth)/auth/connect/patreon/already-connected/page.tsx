import { faPatreon } from '@fortawesome/free-brands-svg-icons';
import { Metadata } from 'next';
import AuthStatus from '@/components/feature/auth/AuthStatus';

export const metadata: Metadata = {
  title: 'Already connected',
};

const PatreonAlreadyConnectedPage = () => {
  return (
    <AuthStatus
      title="Already connected"
      message="Your account already has a Patreon connection. Disconnect it first before linking a new one."
      icon={faPatreon}
      action={{
        href: '/settings/account',
        text: 'Go to settings',
        variant: 'patreon',
      }}
    />
  );
};

export default PatreonAlreadyConnectedPage;
