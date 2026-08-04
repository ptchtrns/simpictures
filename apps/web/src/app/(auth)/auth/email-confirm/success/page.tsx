import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faAngleRight, faEnvelope } from '@fortawesome/free-solid-svg-icons';
import { Metadata } from 'next';
import { Button } from '@/components/common/Button';

export const metadata: Metadata = {
  title: 'E-mail verified',
};

const EmailSent = async () => {
  return (
    <>
      <h1 className="text-3xl font-extrabold block mb-2">E-mail verified!</h1>
      <p className="text-base font-normal block mb-12">
        You can now use your account
      </p>
      <FontAwesomeIcon
        aria-hidden="true"
        icon={faEnvelope}
        className="text-8xl block text-center w-full"
      />
      <Button
        icon={faAngleRight}
        href="/auth/sign-in"
        variant="blue"
        text="Continue"
        className="mb-4 mt-12 w-full"
      />
    </>
  );
};

export default EmailSent;
