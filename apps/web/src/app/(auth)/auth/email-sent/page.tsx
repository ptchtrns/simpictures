import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEnvelope, faAngleRight } from '@fortawesome/free-solid-svg-icons';
import { Metadata } from 'next';
import { Button } from '@/components/common/Button';

export const metadata: Metadata = {
  title: 'Check your e-mail',
};

const EmailSent = async () => {
  return (
    <>
      <h1 className="text-3xl font-extrabold block mb-2">
        Please confirm your e-mail
      </h1>
      <span className="text-base font-normal block mb-12">
        Please check your inbox and follow the link provided for verification.
      </span>
      <FontAwesomeIcon
        aria-hidden="true"
        icon={faEnvelope}
        className="text-8xl block text-center w-full"
      />
      <Button
        icon={faAngleRight}
        href="/member"
        variant="blue"
        text="Continue"
        className="mb-4 mt-12 w-full"
      />
    </>
  );
};

export default EmailSent;
