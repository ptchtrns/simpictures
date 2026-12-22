'use client';

import { faKey, faFloppyDisk } from '@fortawesome/free-solid-svg-icons';
type ChangePasswordPayload = { oldPassword: string; newPassword: string };
import { Button } from '@/components/common/Button';
import Input from '@/components/common/Input';
import FormMessage from '@/components/common/FormMessage';
import { useForm } from 'react-hook-form';
import FormGroup from '@/components/common/FormGroup';
import { useIdentityCheckedFetch } from '@/lib/hooks/useIdentityCheckedFetch';

type ChangePasswordFormInputs = {
  oldPassword: string;
  newPassword: string;
  repeatNewPassword: string;
};

const ChangePassword = () => {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { isSubmitting, errors },
  } = useForm<ChangePasswordFormInputs>();
  const checkedFetch = useIdentityCheckedFetch();

  const onSubmit = async (data: ChangePasswordFormInputs) => {
    try {
      if (data.newPassword !== data.repeatNewPassword) {
        setError('repeatNewPassword', {
          type: 'manual',
          message: 'Passwords do not match',
        });
        return;
      }

      const payload: ChangePasswordPayload = {
        oldPassword: data.oldPassword,
        newPassword: data.newPassword,
      };

      const res = await checkedFetch('/api/v1/settings/account/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const response = await res.json();

      if (response.fieldErrors) {
        Object.entries(response.fieldErrors).forEach(([field, message]) => {
          if (field) {
            setError(field as keyof ChangePasswordFormInputs, {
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

      reset();
    } catch (err) {
      setError('root', { type: 'server', message: 'Failed to submit' });
      console.log(err);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <FormGroup title="Change password" className="p-4 flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Input
            label="Old password"
            message={errors.oldPassword?.message}
            type="password"
            placeholder="Old password"
            id="oldPassword"
            {...register('oldPassword', {
              required: 'Old password is required',
            })}
            icon={faKey}
          />
          <Input
            label="New password"
            message={errors.newPassword?.message}
            type="password"
            placeholder="New password"
            id="newPassword"
            {...register('newPassword', {
              required: 'New password is required',
              minLength: { value: 6, message: 'Minimum 6 characters' },
            })}
            icon={faKey}
          />
          <Input
            label="Repeat new password"
            message={errors.repeatNewPassword?.message}
            type="password"
            placeholder="Repeat new password"
            id="repeatNewPassword"
            {...register('repeatNewPassword', {
              required: 'Please repeat new password',
            })}
            icon={faKey}
          />
        </div>
        {errors.root && (
          <FormMessage type="error" className="mt-2">
            {errors.root.message}
          </FormMessage>
        )}
        <Button
          icon={faFloppyDisk}
          submit={true}
          text={isSubmitting ? 'Changing...' : 'Change password'}
          disabled={isSubmitting}
          variant="blue"
        />
      </FormGroup>
    </form>
  );
};

export default ChangePassword;
