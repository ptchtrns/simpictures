import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faDiscord } from '@fortawesome/free-brands-svg-icons';
import { faAngleRight } from '@fortawesome/free-solid-svg-icons';
import { Metadata } from 'next';
import { Button } from '@/components/common/Button';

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
    <>
      <h1 className="text-3xl font-extrabold block mb-2">Connection failed</h1>
      <p className="text-base font-normal block mb-12">{message}</p>
      <FontAwesomeIcon
        aria-hidden="true"
        icon={faDiscord}
        className="text-8xl block text-center w-full mb-12"
      />
      <Button
        icon={faAngleRight}
        href="/"
        variant="blue"
        text="Back to SimPictures"
        className="mb-4 w-full"
      />
    </>
  );
};

export default DiscordErrorPage;
