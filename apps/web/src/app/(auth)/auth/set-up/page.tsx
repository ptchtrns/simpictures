import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faAngleRight, faSliders } from '@fortawesome/free-solid-svg-icons';
import { Metadata } from 'next';
import NotificationsForm from '@/components/feature/settings/notifications/NotificationsForm';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { ThemedLink } from '@/components/common/ThemedLink';
import BlockElement from '@/components/common/BlockElement';
import { Button } from '@/components/common/Button';
import { getConfig } from '@/lib/config';

export const metadata: Metadata = {
  title: 'Set up your account',
};

export default async function SetUp() {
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
      <FontAwesomeIcon
        aria-hidden="true"
        icon={faSliders}
        className="text-8xl block text-center w-full my-12"
      />
      <h2 className="mb-2">Notification options</h2>
      <p className="mb-4">
        Here you can set up notifications you&apos;d like to receive - you can
        always change these settings later.
      </p>
      <BlockElement className="p-4">
        <NotificationsForm />
      </BlockElement>
      <h2 className="mb-2 mt-4">Before you upload...</h2>
      <p className="mb-4">
        We manually check every screenshot you upload. If you want to have the
        best chance for your submissions getting accepted, as well as to learn
        the best practices in virtual aviation photography,{' '}
        <b>
          I highly recommend to read{' '}
          <ThemedLink
            href="/blog/perfect-screenshots"
            isExternal
            withIcon
            ariaLabel="Read the perfect screenshots guide"
          >
            this article
          </ThemedLink>
        </b>
        , which will help you understand SimPictures standards.
      </p>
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
        href="/auth/email-sent"
        variant="blue"
        text="Continue"
        className="mb-4 w-full"
      />
    </>
  );
}
