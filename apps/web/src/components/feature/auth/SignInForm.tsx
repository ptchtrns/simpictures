'use client';

import { useEffect, useMemo } from 'react';
import {
  faUser,
  faKey,
  faRightToBracket,
} from '@fortawesome/free-solid-svg-icons';
import Input from '@/components/common/Input';
import { ThemedLink } from '@/components/common/ThemedLink';
import FormMessage from '@/components/common/FormMessage';
import { useRouter, useSearchParams } from 'next/navigation';
import AuthBackButton from './AuthBackButton';
import { Button } from '@/components/common/Button';
import { useForm } from 'react-hook-form';

type SignInFormInputs = {
  username: string;
  password: string;
};

const SignInForm = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const username = searchParams.get('username') ?? '';

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { isSubmitting, errors },
  } = useForm<SignInFormInputs>({
    defaultValues: {
      username: username,
    },
  });

  useEffect(() => {
    setValue('username', username);
  }, [username, setValue]);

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
    const res = await fetch('/api/v1/auth/sign-in', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: data.username,
        password: data.password,
        platform: platformValue,
      }),
    });
    const response = await res.json();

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

    if (!res.ok) {
      setError('root', { type: 'server', message: response.message });
      return;
    }

    router.push('/member/');
  };

  return (
    <div className="flex flex-col gap-6">
      <AuthBackButton href="/auth/" />
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold block">Already a member?</h1>
        <span className="text-base font-normal block">
          Sign in to access all of the features. We&apos;re thrilled to have you
          back!
        </span>
      </div>
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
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
          className="w-full"
          disabled={isSubmitting}
        />
        {errors.root && <FormMessage>{errors.root.message}</FormMessage>}
      </form>
    </div>
  );
};

export default SignInForm;
