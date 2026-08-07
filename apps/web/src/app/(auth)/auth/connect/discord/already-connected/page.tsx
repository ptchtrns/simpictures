import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faDiscord } from '@fortawesome/free-brands-svg-icons';
import { faAngleRight } from '@fortawesome/free-solid-svg-icons';
import { Metadata } from 'next';
import { Button } from '@/components/common/Button';

export const metadata: Metadata = {
  title: 'Already connected',
};

const DiscordAlreadyConnectedPage = () => {
  return (
    <>
      <h1 className="text-3xl font-extrabold block mb-2">Already connected</h1>
      <p className="text-base font-normal block mb-12">
        Your account already has a Discord connection. Disconnect it first
        before linking a new one.
      </p>
      <FontAwesomeIcon
        aria-hidden="true"
        icon={faDiscord}
        className="text-8xl block text-center w-full mb-12"
      />
      <Button
        icon={faAngleRight}
        href="/settings/account"
        variant="discord"
        text="Go to settings"
        className="mb-4 w-full"
      />
    </>
  );
};

export default DiscordAlreadyConnectedPage;
