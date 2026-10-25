'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';
import { faCode } from '@fortawesome/free-solid-svg-icons';

import Input from '@/components/common/Input';
import DatabaseForm, {
  CreatedEntry,
  postCatalogEntry,
} from '@/components/feature/moderation/database/DatabaseForm';

type DeveloperFormInputs = {
  name: string;
};

const defaultValues: DeveloperFormInputs = { name: '' };

const DeveloperForm = () => {
  const queryClient = useQueryClient();
  const [created, setCreated] = useState<CreatedEntry | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting, isValid },
  } = useForm<DeveloperFormInputs>({ mode: 'onChange', defaultValues });

  const onSubmit = async (data: DeveloperFormInputs) => {
    setCreated(null);
    const entry = await postCatalogEntry(
      '/api/v1/moderation/database/developers',
      data,
      setError,
    );
    if (!entry) return;
    // Cached developer searches would otherwise miss the new entry.
    queryClient.invalidateQueries({ queryKey: ['developers'] });
    reset(defaultValues);
    setCreated(entry);
  };

  return (
    <DatabaseForm
      title="Add a developer"
      onSubmit={handleSubmit(onSubmit)}
      canSubmit={isValid}
      isSubmitting={isSubmitting}
      rootError={errors.root?.message}
      created={created}
    >
      <Input
        icon={faCode}
        type="text"
        placeholder="Fenix Simulations"
        id="developerName"
        label="Name"
        required
        maxLength={255}
        {...register('name', {
          required: 'Developer name is required',
          validate: (value) => !!value.trim() || 'Developer name is required',
        })}
        message={errors.name?.message}
      />
    </DatabaseForm>
  );
};

export default DeveloperForm;
