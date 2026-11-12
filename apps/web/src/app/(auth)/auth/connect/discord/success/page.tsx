import { faDiscord } from '@fortawesome/free-brands-svg-icons';
import { Metadata } from 'next';
import AuthStatus from '@/components/feature/auth/AuthStatus';

export const metadata: Metadata = {
  title: 'Discord connected',
};

const DiscordSuccessPage = () => {
  return (
    <AuthStatus
      title="Discord connected!"
      message="Your Discord account has been linked successfully."
      icon={faDiscord}
      action={{ href: '/', text: 'Back to SimPictures' }}
    />
  );
};

export default DiscordSuccessPage;
