'use client';

import { useState } from 'react';
import { faUser, faKey, faFileExport } from '@fortawesome/free-solid-svg-icons';
import Input from '@/components/common/Input';
import FormMessage from '@/components/common/FormMessage';
import { Button } from '@/components/common/Button';
import { useForm } from 'react-hook-form';

type GdprExportFormInputs = {
  username: string;
  passphrase: string;
};

const GdprExportForm = () => {
  const [triggeredFor, setTriggeredFor] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<GdprExportFormInputs>();

  const onSubmit = async (data: GdprExportFormInputs) => {
    setTriggeredFor(null);
    const res = await fetch('/api/v1/moderation/gdpr-export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: data.username,
        passphrase: data.passphrase,
      }),
    });
    const response = await res.json();

    if (response.fieldErrors) {
      Object.entries(response.fieldErrors).forEach(([field, message]) => {
        if (field) {
          setError(field as keyof GdprExportFormInputs, {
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

    setTriggeredFor(data.username);
    reset();
  };

  return (
    <div className="max-w-lg">
      <h1 className="text-3xl font-extrabold block mb-2">GDPR data export</h1>
      <span className="text-base font-normal block mb-6">
        Triggers a full personal data export for a user. Once the export archive
        is ready, the user receives an e-mail with a download link that requires
        their account password. Use only for verified GDPR requests from Jira.
      </span>
      <form onSubmit={handleSubmit(onSubmit)}>
        <Input
          icon={faUser}
          type="text"
          placeholder="Username"
          id="gdprUsername"
          {...register('username', { required: 'Username is required' })}
          maxLength={100}
          message={errors.username?.message}
          label="Username or e-mail"
        />
        <Input
          icon={faKey}
          type="password"
          placeholder="Passphrase"
          id="gdprPassphrase"
          {...register('passphrase', { required: 'Passphrase is required' })}
          maxLength={200}
          message={errors.passphrase?.message}
          label="Export passphrase"
        />
        <Button
          icon={faFileExport}
          text={isSubmitting ? 'Loading...' : 'Trigger export'}
          submit
          variant="blue"
          className="mt-6 w-full"
          disabled={isSubmitting}
        />
        {errors.root && <FormMessage>{errors.root.message}</FormMessage>}
        {triggeredFor && (
          <FormMessage>
            Export for {triggeredFor} has been triggered. The user will receive
            an e-mail once the archive is ready.
          </FormMessage>
        )}
      </form>
    </div>
  );
};

export default GdprExportForm;
