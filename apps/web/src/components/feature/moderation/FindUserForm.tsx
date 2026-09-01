'use client';

import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { faMagnifyingGlass, faUser } from '@fortawesome/free-solid-svg-icons';

import Input from '@/components/common/Input';
import FormMessage from '@/components/common/FormMessage';
import { Button } from '@/components/common/Button';

type FindUserFormInputs = {
  identifier: string;
};

const FindUserForm = () => {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm<FindUserFormInputs>();

  const onSubmit = async (data: FindUserFormInputs) => {
    const res = await fetch('/api/v1/moderation/user/find', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: data.identifier }),
    });
    const response = await res.json();

    if (response.fieldErrors) {
      Object.entries(response.fieldErrors).forEach(([field, message]) => {
        setError(field as keyof FindUserFormInputs, {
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

    router.push(`/member/${response.data.username}`);
  };

  return (
    <div className="max-w-lg">
      <h1 className="text-3xl font-extrabold block mb-2">Find a user</h1>
      <span className="text-base font-normal block mb-6">
        Opens a member&apos;s profile, where the moderation panel for that
        account lives. Matches a username, a user ID, an e-mail address, or a
        Discord user ID.
      </span>
      <form onSubmit={handleSubmit(onSubmit)}>
        <Input
          icon={faUser}
          type="text"
          placeholder="Username, ID, e-mail or Discord ID"
          id="findUserIdentifier"
          {...register('identifier', {
            required: 'Enter a username, ID, e-mail or Discord ID',
          })}
          maxLength={255}
          message={errors.identifier?.message}
          label="Username, ID, e-mail or Discord ID"
        />
        <Button
          icon={faMagnifyingGlass}
          /* Navigation outlives the submit, so the button stays busy until it. */
          text={isSubmitting || isSubmitSuccessful ? 'Loading...' : 'Open user'}
          submit
          variant="blue"
          className="mt-6 w-full"
          disabled={isSubmitting || isSubmitSuccessful}
        />
        {errors.root && <FormMessage>{errors.root.message}</FormMessage>}
      </form>
    </div>
  );
};

export default FindUserForm;
