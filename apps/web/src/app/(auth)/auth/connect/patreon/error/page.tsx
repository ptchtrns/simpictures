import { faPatreon } from '@fortawesome/free-brands-svg-icons';
import { Metadata } from 'next';
import AuthStatus from '@/components/feature/auth/AuthStatus';

export const metadata: Metadata = {
  title: 'Connection failed',
};

const REASON_MESSAGES: Record<string, string> = {
  denied: 'Patreon authorization was denied or cancelled.',
  invalid_params: 'Invalid or missing authorization parameters.',
  missing_state: 'OAuth state missing. Please try connecting again.',
  state_mismatch: 'OAuth state mismatch. Please try connecting again.',
  config_error: 'Patreon connections are not configured right now.',
  token_exchange_failed: 'Failed to exchange authorization code with Patreon.',
  user_fetch_failed: 'Failed to retrieve Patreon account info.',
  unexpected_error: 'An unexpected error occurred while connecting Patreon.',
};

interface PageProps {
  searchParams: Promise<{ reason?: string }>;
}

const PatreonErrorPage = async ({ searchParams }: PageProps) => {
  const { reason } = await searchParams;
  const message =
    (reason && REASON_MESSAGES[reason]) ??
    'An unexpected error occurred while connecting Patreon.';

  return (
    <AuthStatus
      title="Connection failed"
      message={message}
      icon={faPatreon}
      action={{ href: '/', text: 'Back to SimPictures' }}
    />
  );
};

export default PatreonErrorPage;
