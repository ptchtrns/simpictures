'use client';

import { useRouter } from 'next/navigation';
import { faRightToBracket } from '@fortawesome/free-solid-svg-icons';
import AuthBackButton from './AuthBackButton';
import PasskeyCheck from './PasskeyCheck';

const TwoFactorForm = () => {
  const router = useRouter();

  return (
    <div className="flex flex-col gap-6">
      <AuthBackButton href="/auth/sign-in" />
      <PasskeyCheck
        heading={
          <h1 className="text-3xl font-extrabold block">
            Two-factor authentication
          </h1>
        }
        passkeyText="Confirm it is you with one of your passkeys."
        optionsUrl="/api/v1/auth/two-factor/options"
        verifyUrl="/api/v1/auth/two-factor"
        submitIcon={faRightToBracket}
        submitText="Log in"
        onVerified={() => router.push('/member/')}
      />
    </div>
  );
};

export default TwoFactorForm;
