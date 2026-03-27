'use client';

import { faKey, faFloppyDisk } from '@fortawesome/free-solid-svg-icons';
import changePassword, {
  ChangePasswordPayload,
} from '@/app/actions/user/settings/changePassword';
import { Button } from '@/components/common/Button';
import Input from '@/components/common/Input';
import FormMessage from '@/components/common/FormMessage';
import { useForm } from 'react-hook-form';
import FormGroup from '@/components/common/FormGroup';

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

      const response = await changePassword(payload);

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

      if (!response.success) {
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
    <FormGroup title='Change password' className='p-4'>
      <form onSubmit={handleSubmit(onSubmit)}>
        <Input
          label="Old password"
          message={errors.oldPassword?.message}
          type="password"
          placeholder="Old password"
          id="oldPassword"
          {...register('oldPassword', { required: 'Old password is required' })}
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
          className="mt-6"
          variant="blue"
        />
      </form>
    </FormGroup>
  );
};

export default ChangePassword;
