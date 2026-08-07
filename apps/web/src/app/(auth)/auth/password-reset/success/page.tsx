import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEnvelope } from '@fortawesome/free-solid-svg-icons';
import { Metadata } from 'next';
import AuthBackButton from '@/components/feature/auth/AuthBackButton';

export const metadata: Metadata = {
  title: 'E-mail sent',
};

const EmailSent = async () => {
  return (
    <>
      <AuthBackButton href="/auth/" />
      <h1 className="text-3xl font-extrabold block mb-2">E-mail sent!</h1>
      <span className="text-base font-normal block mb-12">
        If an account exists with this e-mail, you will receive a link to reset
        your password. Please check your inbox.
      </span>
      <FontAwesomeIcon
        aria-hidden="true"
        icon={faEnvelope}
        className="text-8xl block text-center w-full mb-12"
      />
    </>
  );
};

export default EmailSent;
