'use client';

import { useMemo } from 'react';
import { signIn, SignInPayload } from '@/app/actions/auth/signIn';

import {
  faUser,
  faKey,
  faRightToBracket,
} from '@fortawesome/free-solid-svg-icons';
import Input from '@/components/common/Input';
import { ThemedLink } from '@/components/common/ThemedLink';
import FormMessage from '@/components/common/FormMessage';
import { useSearchParams } from 'next/navigation';
import AuthBackButton from '../AuthBackButton';
import { Button } from '@/components/common/Button';
import { useForm } from 'react-hook-form';

type SignInFormInputs = {
  username: string;
  password: string;
};

export default function SignInForm() {
  const searchParams = useSearchParams();
  const username = searchParams.get('username') ?? '';

  const {
    register,
    handleSubmit,
    setError,
    formState: { isSubmitting, errors },
  } = useForm<SignInFormInputs>({
    defaultValues: {
      username: username,
    },
  });

  const platformValue = useMemo(() => {
    if (navigator.userAgentData) {
      const brands = navigator.userAgentData.brands;
      const browser =
        brands?.map((b) => b.brand).join(', ') ?? 'Unknown browser';
      const platform = navigator.userAgentData.platform ?? 'unknown platform';
      return `${browser}, ${platform}`;
    }
    return navigator.userAgent ?? 'Unknown';
  }, []);

  const onSubmit = async (data: SignInFormInputs) => {
    const payload: SignInPayload = {
      username: data.username,
      password: data.password,
      platform: platformValue,
    };

    const response = await signIn(payload);

    if (response.fieldErrors) {
      Object.entries(response.fieldErrors).forEach(([field, message]) => {
        if (field) {
          setError(field as keyof SignInFormInputs, {
            type: 'server',
            message: message as string,
          });
        }
      });
      return;
    }

    if (!response.success) {
      setError('root', { type: 'server', message: response.message });
      return;
    }
  };

  return (
    <>
      <AuthBackButton href="/auth/" />
      <h1 className="text-3xl font-extrabold block mb-2">Already a member?</h1>
      <span className="text-base font-normal block mb-6">
        Sign in to access all of the features. We&apos;re thrilled to have you
        back!
      </span>
      <form onSubmit={handleSubmit(onSubmit)}>
        <Input
          icon={faUser}
          type="text"
          placeholder="Username"
          id="usernameLogin"
          {...register('username', { required: 'Username is required' })}
          maxLength={100}
          message={errors.username?.message}
          label="Username or e-mail"
        />
        <Input
          icon={faKey}
          type="password"
          placeholder="Password"
          id="passwordLogin"
          {...register('password', { required: 'Password is required' })}
          maxLength={100}
          message={errors.password?.message}
          label="Password"
        />
        <ThemedLink className="text-md" href="/auth/password-reset" withIcon>
          Forgot your password?
        </ThemedLink>
        <Button
          icon={faRightToBracket}
          text={isSubmitting ? 'Loading...' : 'Log in'}
          submit
          variant="blue"
          className="mt-6 w-full"
          disabled={isSubmitting}
        />
        {errors.root && <FormMessage>{errors.root.message}</FormMessage>}
      </form>
    </>
  );
}
