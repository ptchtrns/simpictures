'use client';

import { faUser, faUserPlus } from '@fortawesome/free-solid-svg-icons';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import Input from '@/components/common/Input';
import Checkbox from '@/components/common/Checkbox';
import FormMessage from '@/components/common/FormMessage';
import { Button } from '@/components/common/Button';
import { ThemedLink } from '@/components/common/ThemedLink';
import AuthBackButton from './AuthBackButton';

type GoogleSignUpFormInputs = {
  username: string;
  agree: boolean;
  newsletter: boolean;
};

const GoogleSignUpForm = ({
  email,
  suggestedUsername,
}: {
  email: string;
  suggestedUsername: string;
}) => {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    formState: { isSubmitting, errors },
  } = useForm<GoogleSignUpFormInputs>({
    defaultValues: { username: suggestedUsername },
  });

  const onSubmit = async (data: GoogleSignUpFormInputs) => {
    const res = await fetch('/api/v1/auth/sign-up/google', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const response = await res.json();

    if (response.fieldErrors) {
      Object.entries(response.fieldErrors).forEach(([field, message]) => {
        setError(field as keyof GoogleSignUpFormInputs, {
          type: 'server',
          message: message as string,
        });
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
        <h1 className="text-3xl font-extrabold block">Create your account</h1>
        <span className="text-base font-normal block">
          No SimPictures account is connected to{' '}
          <b className="break-all">{email}</b> yet. Create one below, you will
          log in with this Google account.
        </span>
      </div>
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <Input
          icon={faUser}
          type="text"
          {...register('username', { required: 'Username is required' })}
          placeholder="Username"
          id="usernameGoogleSignUp"
          message={errors.username?.message}
          label="Username"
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
          text={isSubmitting ? 'Loading...' : `Create account for ${email}`}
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

export default GoogleSignUpForm;
