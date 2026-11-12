import { faAngleRight } from '@fortawesome/free-solid-svg-icons';
import { Metadata } from 'next';
import NotificationsForm from '@/components/feature/settings/notifications/NotificationsForm';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { ThemedLink } from '@/components/common/ThemedLink';
import { Button } from '@/components/common/Button';
import { getConfig } from '@/lib/config';
import { USER_ROLE } from '@simpictures/shared';

export const metadata: Metadata = {
  title: 'Set up your account',
};

const SetUp = async () => {
  const [configError, config] = getConfig();
  const user = await getSessionUser();

  if (!user) {
    redirect('/auth');
  }

  return (
    <>
      <h1 className="text-3xl font-extrabold block mb-2">
        Welcome to SimPictures!
      </h1>
      <span className="text-base font-normal block mb-4">
        Let&apos;s set up a few things so you are ready to go.
      </span>
      <h2 className="mb-2">Notification options</h2>
      <p className="mb-4">
        Here you can set up notifications you&apos;d like to receive - you can
        always change these settings later.
      </p>
      <NotificationsForm />
      <h2 className="mb-2">Join our Discord community!</h2>
      <p className="mb-8">
        Hang out with the community in our{' '}
        <b>
          <ThemedLink
            href={configError ? '' : config.NEXT_PUBLIC_DISCORD_INVITE_URL}
            isExternal
            withIcon
          >
            Discord server
          </ThemedLink>
        </b>
        !
      </p>
      <Button
        icon={faAngleRight}
        // Google sign-ups arrive with the e-mail already confirmed
        href={
          user.roles.includes(USER_ROLE.EMAIL_VERIFIED)
            ? '/member'
            : '/auth/email-sent'
        }
        variant="blue"
        text="Continue"
        className="mb-4 w-full"
      />
    </>
  );
};

export default SetUp;
