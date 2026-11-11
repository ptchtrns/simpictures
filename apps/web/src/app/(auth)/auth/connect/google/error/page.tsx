import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGoogle } from '@fortawesome/free-brands-svg-icons';
import { faAngleRight } from '@fortawesome/free-solid-svg-icons';
import { Metadata } from 'next';
import { Button } from '@/components/common/Button';

export const metadata: Metadata = {
  title: 'Google sign-in failed',
};

const REASON_MESSAGES: Record<string, string> = {
  denied: 'Google authorization was denied or cancelled.',
  invalid_params: 'Invalid or missing authorization parameters.',
  missing_state: 'OAuth state missing. Please try again.',
  malformed_state: 'OAuth state was malformed. Please try again.',
  state_mismatch: 'OAuth state mismatch. Please try again.',
  config_error: 'Google sign-in is not configured right now.',
  token_exchange_failed: 'Failed to exchange authorization code with Google.',
  user_fetch_failed: 'Failed to retrieve Google account info.',
  email_unverified: 'The e-mail of this Google account is not verified.',
  temporarily_disabled: 'Please try again later.',
  email_unavailable:
    'An account with this e-mail already exists. Log in with your password and connect Google in account settings.',
  already_connected:
    'Your account already has a Google connection. Disconnect it first before connecting a new one.',
  connected_elsewhere:
    'This Google account is already connected to another SimPictures account.',
  banned: 'You were banned. Contact support@simpictures.com for more info.',
  unexpected_error:
    'An unexpected error occurred while signing in with Google.',
};

// Where the user most likely wants to continue from each error.
const REASON_TARGETS: Record<string, { href: string; text: string }> = {
  email_unavailable: { href: '/auth/sign-in', text: 'Log in' },
  already_connected: { href: '/settings/account', text: 'Go to settings' },
  connected_elsewhere: { href: '/settings/account', text: 'Go to settings' },
};

interface PageProps {
  searchParams: Promise<{ reason?: string }>;
}

const GoogleErrorPage = async ({ searchParams }: PageProps) => {
  const { reason } = await searchParams;
  const message =
    (reason ? REASON_MESSAGES[reason] : undefined) ??
    REASON_MESSAGES.unexpected_error;
  const target = (reason ? REASON_TARGETS[reason] : undefined) ?? {
    href: '/auth',
    text: 'Back to sign-in',
  };

  return (
    <>
      <h1 className="text-3xl font-extrabold block mb-2">
        Google sign-in failed
      </h1>
      <p className="text-base font-normal block mb-12">{message}</p>
      <FontAwesomeIcon
        aria-hidden="true"
        icon={faGoogle}
        className="text-8xl block text-center w-full mb-12"
      />
      <Button
        icon={faAngleRight}
        href={target.href}
        variant="blue"
        text={target.text}
        className="mb-4 w-full"
      />
    </>
  );
};

export default GoogleErrorPage;
