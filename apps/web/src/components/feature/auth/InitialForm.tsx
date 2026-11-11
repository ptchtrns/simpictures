'use client';

import { Button } from '@/components/common/Button';
import Input from '@/components/common/Input';
import Separator from '@/components/common/Separator';
import {
  faRightToBracket,
  faUser,
  faUserPlus,
} from '@fortawesome/free-solid-svg-icons';
import { ChangeEvent, useState } from 'react';
import { z } from 'zod';
import AuthBackButton from '@/components/feature/auth/AuthBackButton';
import GoogleButton from '@/components/feature/auth/GoogleButton';

const InitialForm = ({ googleEnabled }: { googleEnabled: boolean }) => {
  const [userInput, setUserInput] = useState('');

  const isEmail = z.email().safeParse(userInput).success;

  const signUpHref = isEmail
    ? `/auth/sign-up/?email=${encodeURIComponent(userInput)}`
    : `/auth/sign-up/?username=${encodeURIComponent(userInput)}`;

  return (
    <div className="flex flex-col gap-6">
      <AuthBackButton href="/" />
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold block">Welcome!</h1>
        <span className="text-base font-normal block">
          Please select an option to authorise yourself
        </span>
      </div>
      {googleEnabled && (
        <>
          <GoogleButton />
          <div className="flex items-center gap-3 text-sp-gray-500 dark:text-sp-gray-400">
            <Separator className="grow" />
            <span>or</span>
            <Separator className="grow" />
          </div>
        </>
      )}
      <Input
        icon={faUser}
        type="text"
        placeholder="Username"
        id="usernameLogin"
        name="username"
        defaultValue={userInput}
        onChange={(e: ChangeEvent<HTMLInputElement>) =>
          setUserInput(e.target.value)
        }
        required={true}
        maxLength={100}
        label="Username or e-mail"
      />
      <div className="flex flex-col gap-4">
        <Button
          icon={faRightToBracket}
          href={`/auth/sign-in/?username=${encodeURIComponent(userInput)}`}
          text="Log in"
          className="w-full"
          variant="blue"
        />
        <Button
          icon={faUserPlus}
          href={signUpHref}
          text="Sign up"
          className="w-full"
          variant="green"
        />
      </div>
    </div>
  );
};

export default InitialForm;
