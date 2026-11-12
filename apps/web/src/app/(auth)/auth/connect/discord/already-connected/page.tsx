import { faDiscord } from '@fortawesome/free-brands-svg-icons';
import { Metadata } from 'next';
import AuthStatus from '@/components/feature/auth/AuthStatus';

export const metadata: Metadata = {
  title: 'Already connected',
};

const DiscordAlreadyConnectedPage = () => {
  return (
    <AuthStatus
      title="Already connected"
      message="Your account already has a Discord connection. Disconnect it first before linking a new one."
      icon={faDiscord}
      action={{
        href: '/settings/account',
        text: 'Go to settings',
        variant: 'discord',
      }}
    />
  );
};

export default DiscordAlreadyConnectedPage;
