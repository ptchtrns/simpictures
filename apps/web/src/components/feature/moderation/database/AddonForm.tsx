'use client';

import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  faCode,
  faLocationDot,
  faPuzzlePiece,
} from '@fortawesome/free-solid-svg-icons';

import Input from '@/components/common/Input';
import SearchableSelect from '@/components/common/SearchableSelect';
import { useAsyncSelectLoaders } from '@/lib/hooks/useAsyncSelectLoaders';
import DatabaseForm, {
  CreatedEntry,
  postCatalogEntry,
} from '@/components/feature/moderation/database/DatabaseForm';
import FlightsimCheckboxes, {
  FlightsimOption,
} from '@/components/feature/moderation/database/FlightsimCheckboxes';

type SelectOption = { value: string; label: string };

type AddonFormInputs = {
  name: string;
  airportIds: SelectOption[];
  developerId: SelectOption | null;
  flightsimIds: number[];
};

const defaultValues: AddonFormInputs = {
  name: '',
  airportIds: [],
  developerId: null,
  flightsimIds: [],
};

const AddonForm = ({ flightsims }: { flightsims: FlightsimOption[] }) => {
  const [created, setCreated] = useState<CreatedEntry | null>(null);
  // Checkbox keeps its own checked state, so a reset has to remount the list.
  const [resetCount, setResetCount] = useState(0);
  const { loadAirportOptions, loadDeveloperOptions } = useAsyncSelectLoaders();
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting, isValid },
  } = useForm<AddonFormInputs>({ mode: 'onChange', defaultValues });

  const onSubmit = async (data: AddonFormInputs) => {
    setCreated(null);
    const entry = await postCatalogEntry(
      '/api/v1/moderation/database/addons',
      {
        name: data.name,
        airportIds: data.airportIds.map((option) => Number(option.value)),
        developerId: Number(data.developerId?.value),
        flightsimIds: data.flightsimIds,
      },
      setError,
    );
    if (!entry) return;
    reset(defaultValues);
    setResetCount((count) => count + 1);
    setCreated(entry);
  };

  return (
    <DatabaseForm
      title="Add an addon"
      onSubmit={handleSubmit(onSubmit)}
      canSubmit={isValid}
      isSubmitting={isSubmitting}
      rootError={errors.root?.message}
      created={created}
    >
      <Input
        icon={faPuzzlePiece}
        type="text"
        placeholder="Helsinki-Vantaa"
        id="addonName"
        label="Name"
        required
        maxLength={255}
        {...register('name', {
          required: 'Addon name is required',
          validate: (value) => !!value.trim() || 'Addon name is required',
        })}
        message={errors.name?.message}
      />
      <Controller
        name="airportIds"
        control={control}
        rules={{
          validate: (value) =>
            value.length <= 50 || 'An addon can list 50 airports at most',
        }}
        render={({ field }) => (
          <SearchableSelect
            label="Airports"
            id="addonAirports"
            loadOptions={loadAirportOptions}
            icon={faLocationDot}
            name="airportIds"
            isMulti
            value={field.value}
            onChange={(options) => field.onChange(options)}
            placeholder="EFHK"
            message={errors.airportIds?.message}
            hint="Airports the addon covers, if any"
          />
        )}
      />
      <Controller
        name="developerId"
        control={control}
        rules={{ required: 'Developer is required' }}
        render={({ field }) => (
          <SearchableSelect
            label="Developer"
            required
            id="addonDeveloper"
            loadOptions={loadDeveloperOptions}
            icon={faCode}
            name="developerId"
            value={field.value}
            onChange={(option) => field.onChange(option)}
            placeholder="Aerosoft"
            message={errors.developerId?.message}
            isClearable
          />
        )}
      />
      <Controller
        name="flightsimIds"
        control={control}
        rules={{
          validate: (value) =>
            value.length > 0 || 'Select at least one flight simulator',
        }}
        render={({ field }) => (
          <FlightsimCheckboxes
            key={resetCount}
            id="addonFlightsims"
            flightsims={flightsims}
            value={field.value}
            onChange={field.onChange}
            message={errors.flightsimIds?.message}
          />
        )}
      />
    </DatabaseForm>
  );
};

export default AddonForm;
