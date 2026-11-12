import { faDiscord } from '@fortawesome/free-brands-svg-icons';
import { Metadata } from 'next';
import AuthStatus from '@/components/feature/auth/AuthStatus';

export const metadata: Metadata = {
  title: 'Connection failed',
};

const REASON_MESSAGES: Record<string, string> = {
  denied: 'Discord authorization was denied or cancelled.',
  invalid_params: 'Invalid or missing authorization parameters.',
  missing_state: 'OAuth state missing. Please try connecting again.',
  malformed_state: 'OAuth state was malformed. Please try connecting again.',
  state_mismatch: 'OAuth state mismatch. Please try connecting again.',
  config_error: 'Discord connections are not configured right now.',
  token_exchange_failed: 'Failed to exchange authorization code with Discord.',
  user_fetch_failed: 'Failed to retrieve Discord user info.',
  unexpected_error: 'An unexpected error occurred while connecting Discord.',
};

interface PageProps {
  searchParams: Promise<{ reason?: string }>;
}

const DiscordErrorPage = async ({ searchParams }: PageProps) => {
  const { reason } = await searchParams;
  const message =
    (reason && REASON_MESSAGES[reason]) ??
    'An unexpected error occurred while connecting Discord.';

  return (
    <AuthStatus
      title="Connection failed"
      message={message}
      icon={faDiscord}
      action={{ href: '/', text: 'Back to SimPictures' }}
    />
  );
};

export default DiscordErrorPage;
