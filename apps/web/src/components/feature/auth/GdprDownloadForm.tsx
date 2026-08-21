'use client';

import { useMemo, useState } from 'react';
import { faKey, faDownload } from '@fortawesome/free-solid-svg-icons';
import Input from '@/components/common/Input';
import FormMessage from '@/components/common/FormMessage';
import { Button } from '@/components/common/Button';
import { useForm } from 'react-hook-form';

type GdprDownloadFormInputs = {
  password: string;
};

const GdprDownloadForm = ({ requestKey }: { requestKey: string }) => {
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<GdprDownloadFormInputs>();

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

  const onSubmit = async (data: GdprDownloadFormInputs) => {
    const res = await fetch('/api/v1/auth/gdpr-download', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        key: requestKey,
        password: data.password,
        platform: platformValue,
      }),
    });
    const response = await res.json();

    if (response.fieldErrors) {
      Object.entries(response.fieldErrors).forEach(([field, message]) => {
        if (field) {
          setError(field as keyof GdprDownloadFormInputs, {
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

    setDownloadUrl(response.data.url);
  };

  if (downloadUrl) {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-extrabold block">
            Your export is ready
          </h1>
          <span className="text-base font-normal block">
            The download link below is valid for one hour. Your export contains
            personal data, so store it somewhere safe.
          </span>
        </div>
        <Button
          icon={faDownload}
          text="Download your data"
          variant="blue"
          className="w-full"
          href={downloadUrl}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold block">
          Download your data export
        </h1>
        <span className="text-base font-normal block">
          To protect your personal data, please confirm your account password to
          access the export archive.
        </span>
      </div>
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <Input
          icon={faKey}
          type="password"
          placeholder="Password"
          id="gdprPassword"
          {...register('password', { required: 'Password is required' })}
          maxLength={100}
          message={errors.password?.message}
          label="Account password"
        />
        <Button
          icon={faDownload}
          text={isSubmitting ? 'Loading...' : 'Continue'}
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

export default GdprDownloadForm;
