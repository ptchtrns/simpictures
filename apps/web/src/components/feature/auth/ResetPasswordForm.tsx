'use client';

import { faAngleRight, faKey } from '@fortawesome/free-solid-svg-icons';
import Input from '@/components/common/Input';
import AuthBackButton from './AuthBackButton';
import { Button } from '@/components/common/Button';
import { useForm } from 'react-hook-form';
import FormMessage from '@/components/common/FormMessage';
import { useMemo } from 'react';
import { useRouter } from 'next/navigation';

type NewPasswordFormInputs = {
  newPassword: string;
  newPasswordConfirm: string;
};

const NewPasswordForm = ({
  resetKey,
  email,
}: {
  resetKey: string;
  email: string;
}) => {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<NewPasswordFormInputs>();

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

  const onSubmit = async (data: NewPasswordFormInputs) => {
    const res = await fetch('/api/v1/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        platform: platformValue,
        resetKey,
        email,
        newPassword: data.newPassword,
      }),
    });
    const response = await res.json();

    if (response.fieldErrors) {
      Object.entries(response.fieldErrors).forEach(([field, message]) => {
        if (field) {
          setError(field as keyof NewPasswordFormInputs, {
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

    router.push('/auth/set-new-password/success');
  };

  return (
    <div className="flex flex-col gap-6">
      <AuthBackButton href="/auth/" />
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold block">Password reset</h1>
        <span className="text-base font-normal block">
          You can now set a new password to your account.
        </span>
      </div>
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <Input
          icon={faKey}
          type="password"
          placeholder="New password"
          id="newPassword"
          {...register('newPassword', { required: 'New password is required' })}
          maxLength={100}
          message={errors.newPassword?.message}
          label="New password"
        />
        <Input
          icon={faKey}
          type="password"
          placeholder="Confirm password"
          id="newPasswordConfirm"
          {...register('newPasswordConfirm', {
            validate: (value) =>
              value === getValues('newPassword') || 'Passwords do not match',
          })}
          maxLength={100}
          message={errors.newPasswordConfirm?.message}
          label="Repeat new password"
        />
        <Button
          icon={faAngleRight}
          text={isSubmitting ? 'Loading...' : 'Reset'}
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

export default NewPasswordForm;
