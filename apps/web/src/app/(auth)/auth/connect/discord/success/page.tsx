import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faAngleRight } from '@fortawesome/free-solid-svg-icons';
import { faDiscord } from '@fortawesome/free-brands-svg-icons';
import { Metadata } from 'next';
import { Button } from '@/components/common/Button';

export const metadata: Metadata = {
  title: 'Discord connected',
};

const DiscordSuccessPage = () => {
  return (
    <>
      <h1 className="text-3xl font-extrabold block mb-2">Discord connected!</h1>
      <p className="text-base font-normal block mb-12">
        Your Discord account has been linked successfully.
      </p>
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

export default DiscordSuccessPage;
