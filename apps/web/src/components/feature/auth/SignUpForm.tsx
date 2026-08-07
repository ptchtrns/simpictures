'use client';

import { useEffect, useMemo } from 'react';
import {
  faUser,
  faKey,
  faEnvelope,
  faUserPlus,
} from '@fortawesome/free-solid-svg-icons';
import Input from '@/components/common/Input';
import Checkbox from '@/components/common/Checkbox';
import FormMessage from '@/components/common/FormMessage';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/common/Button';
import AuthBackButton from './AuthBackButton';
import { ThemedLink } from '@/components/common/ThemedLink';
import { useForm } from 'react-hook-form';

type SignUpFormInputs = {
  username: string;
  email: string;
  password: string;
  passwordConfirm: string;
  agree: boolean;
  newsletter: boolean;
};

const SignUpForm = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const username = searchParams.get('username') ?? '';
  const email = searchParams.get('email') ?? '';
  const {
    register,
    handleSubmit,
    setError,
    getValues,
    setValue,
    formState: { isSubmitting, errors },
  } = useForm<SignUpFormInputs>({
    defaultValues: {
      username: username,
      email: email,
    },
  });

  useEffect(() => {
    setValue('username', username);
    setValue('email', email);
  }, [username, email, setValue]);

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

  const onSubmit = async (data: SignUpFormInputs) => {
    const res = await fetch('/api/v1/auth/sign-up', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: data.username,
        email: data.email,
        password: data.password,
        agree: data.agree,
        newsletter: data.newsletter,
        platform: platformValue,
      }),
    });
    const response = await res.json();

    if (response.fieldErrors) {
      Object.entries(response.fieldErrors).forEach(([field, message]) => {
        if (field) {
          setError(field as keyof SignUpFormInputs, {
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

    router.push('/auth/set-up');
  };

  return (
    <div className="flex flex-col gap-6">
      <AuthBackButton href="/auth/" />
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold block">
          Set up a fresh account!
        </h1>
        <span className="text-base font-normal block">
          Welcome onboard! Get started by creating a new account.
        </span>
      </div>
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <Input
          icon={faUser}
          type="text"
          {...register('username', { required: 'Username is required' })}
          placeholder="Username"
          id="usernameRegister"
          message={errors.username?.message}
          label="Username"
        />
        <Input
          icon={faEnvelope}
          type="text"
          {...register('email', { required: 'E-mail is required' })}
          placeholder="E-mail"
          id="emailRegister"
          message={errors.email?.message}
          label="E-mail"
        />
        <Input
          icon={faKey}
          type="password"
          {...register('password', { required: 'Password is required' })}
          placeholder="Password"
          id="passwordRegister"
          message={errors.password?.message}
          label="Password"
        />
        <Input
          icon={faKey}
          type="password"
          {...register('passwordConfirm', {
            validate: (value) =>
              value === getValues('password') || 'Passwords do not match',
          })}
          placeholder="Confirm password"
          id="passwordConfirmRegister"
          message={errors.passwordConfirm?.message}
          label="Confirm password"
        />
        <Checkbox
          id="agree"
          {...register('agree', { required: 'You must agree to continue' })}
          message={errors.agree?.message}
          required
        >
          I agree to{' '}
          <ThemedLink href="/docs/terms" withIcon isExternal>
            Terms and Conditions
          </ThemedLink>{' '}
          and{' '}
          <ThemedLink href="/docs/privacy" withIcon isExternal>
            Privacy Policy
          </ThemedLink>
        </Checkbox>
        <Checkbox id="newsletter" {...register('newsletter')}>
          I would like to receive the newsletter and stay informed about the
          latest news.
        </Checkbox>
        <Button
          icon={faUserPlus}
          text={isSubmitting ? 'Loading...' : 'Sign Up'}
          submit
          variant="green"
          className="w-full"
          disabled={isSubmitting}
        />
        {errors.root && <FormMessage>{errors.root.message}</FormMessage>}
      </form>
    </div>
  );
};

export default SignUpForm;
