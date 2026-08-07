import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faKey, faAngleRight } from '@fortawesome/free-solid-svg-icons';
import { Metadata } from 'next';
import AuthBackButton from '@/components/feature/auth/AuthBackButton';
import { Button } from '@/components/common/Button';

export const metadata: Metadata = {
  title: 'Password changed',
};

const PasswordIsSet = async () => {
  return (
    <>
      <AuthBackButton href="/auth/" />
      <h1 className="text-3xl font-extrabold block mb-2">
        New password is set!
      </h1>
      <span className="text-base font-normal block mb-12">
        You can now use your account
      </span>
      <FontAwesomeIcon
        aria-hidden="true"
        icon={faKey}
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

export default PasswordIsSet;
