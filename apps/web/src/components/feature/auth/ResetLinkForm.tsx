'use client';

import { faAngleRight, faEnvelope } from '@fortawesome/free-solid-svg-icons';
import Input from '@/components/common/Input';
import FormMessage from '@/components/common/FormMessage';
import AuthBackButton from './AuthBackButton';
import { Button } from '@/components/common/Button';
import { useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';

type ResetLinkFormInputs = {
  email: string;
};

const ResetLinkForm = () => {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetLinkFormInputs>();

  const onSubmit = async (data: ResetLinkFormInputs) => {
    const res = await fetch('/api/v1/auth/send-reset-link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: data.email }),
    });
    const response = await res.json();

    if (response.fieldErrors) {
      Object.entries(response.fieldErrors).forEach(([field, message]) => {
        if (field) {
          setError(field as keyof ResetLinkFormInputs, {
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

    router.push('/auth/password-reset/success');
  };

  return (
    <div className="flex flex-col gap-6">
      <AuthBackButton href="/auth/sign-in" />
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold block">Password reset</h1>
        <span className="text-base font-normal block">
          You will get a link on your email to reset your password.
        </span>
      </div>
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <Input
          icon={faEnvelope}
          type="text"
          placeholder="E-mail"
          id="email"
          {...register('email', {
            required: 'E-mail is required',
            maxLength: 100,
          })}
          maxLength={100}
          message={errors.email?.message}
          label="E-mail"
        />
        <Button
          icon={faAngleRight}
          text={isSubmitting ? 'Loading...' : 'Reset'}
          variant="blue"
          className="w-full"
          submit
          disabled={isSubmitting}
        />
        {errors.root && <FormMessage>{errors.root.message}</FormMessage>}
      </form>
    </div>
  );
};

export default ResetLinkForm;
