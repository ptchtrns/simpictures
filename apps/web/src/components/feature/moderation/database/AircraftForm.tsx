'use client';

import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  faArrowUpRightFromSquare,
  faCode,
  faPlane,
  faTag,
} from '@fortawesome/free-solid-svg-icons';

import Input from '@/components/common/Input';
import SearchableSelect from '@/components/common/SearchableSelect';
import { Button } from '@/components/common/Button';
import { useAsyncSelectLoaders } from '@/lib/hooks/useAsyncSelectLoaders';
import DatabaseForm, {
  CreatedEntry,
  postCatalogEntry,
} from '@/components/feature/moderation/database/DatabaseForm';
import FlightsimCheckboxes, {
  FlightsimOption,
} from '@/components/feature/moderation/database/FlightsimCheckboxes';

const DOC_8643_URL =
  'https://www.icao.int/operational-safety/doc-8643-aircraft-type-designators/search';

type SelectOption = { value: string; label: string };

type AircraftFormInputs = {
  name: string;
  code: string;
  developerId: SelectOption | null;
  flightsimIds: number[];
};

const defaultValues: AircraftFormInputs = {
  name: '',
  code: '',
  developerId: null,
  flightsimIds: [],
};

const AircraftForm = ({ flightsims }: { flightsims: FlightsimOption[] }) => {
  const [created, setCreated] = useState<CreatedEntry | null>(null);
  // Checkbox keeps its own checked state, so a reset has to remount the list.
  const [resetCount, setResetCount] = useState(0);
  const { loadDeveloperOptions } = useAsyncSelectLoaders();
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting, isValid },
  } = useForm<AircraftFormInputs>({ mode: 'onChange', defaultValues });

  const onSubmit = async (data: AircraftFormInputs) => {
    setCreated(null);
    const entry = await postCatalogEntry(
      '/api/v1/moderation/database/aircraft',
      {
        name: data.name,
        code: data.code,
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
      title="Add an aircraft"
      onSubmit={handleSubmit(onSubmit)}
      canSubmit={isValid}
      isSubmitting={isSubmitting}
      rootError={errors.root?.message}
      created={created}
    >
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-3 min-w-0">
          <Input
            icon={faPlane}
            type="text"
            placeholder="Airbus A320neo"
            id="aircraftName"
            label="Name"
            required
            maxLength={255}
            {...register('name', {
              required: 'Aircraft name is required',
              validate: (value) =>
                !!value.trim() || 'Aircraft name is required',
            })}
            message={errors.name?.message}
          />
        </div>
        <div className="flex-1 min-w-0 flex flex-col gap-2">
          <Input
            icon={faTag}
            type="text"
            placeholder="A20N"
            id="aircraftCode"
            label="ICAO"
            required
            hint="ICAO type designator, listed in DOC 8643"
            maxLength={4}
            className="uppercase"
            {...register('code', {
              required: 'ICAO type designator is required',
              pattern: {
                value: /^\s*[A-Za-z0-9]{2,4}\s*$/,
                message:
                  'ICAO type designator must be 2 to 4 letters or digits',
              },
            })}
            message={errors.code?.message}
          />
          <Button
            icon={faArrowUpRightFromSquare}
            text="DOC 8643"
            href={DOC_8643_URL}
            isExternal
            variant="blue"
            className="w-full"
          />
        </div>
      </div>
      <Controller
        name="developerId"
        control={control}
        rules={{ required: 'Developer is required' }}
        render={({ field }) => (
          <SearchableSelect
            label="Developer"
            required
            id="aircraftDeveloper"
            loadOptions={loadDeveloperOptions}
            icon={faCode}
            name="developerId"
            value={field.value}
            onChange={(option) => field.onChange(option)}
            placeholder="Fenix Simulations"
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
            id="aircraftFlightsims"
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

export default AircraftForm;
