'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  faBuilding,
  faTag,
  faTowerBroadcast,
} from '@fortawesome/free-solid-svg-icons';

import Input from '@/components/common/Input';
import DatabaseForm, {
  CreatedEntry,
  postCatalogEntry,
} from '@/components/feature/moderation/database/DatabaseForm';

type AirlineFormInputs = {
  name: string;
  iata: string;
  icao: string;
  callsign: string;
};

const defaultValues: AirlineFormInputs = {
  name: '',
  iata: '',
  icao: '',
  callsign: '',
};

const AirlineForm = () => {
  const [created, setCreated] = useState<CreatedEntry | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting, isValid },
  } = useForm<AirlineFormInputs>({ mode: 'onChange', defaultValues });

  const onSubmit = async (data: AirlineFormInputs) => {
    setCreated(null);
    const entry = await postCatalogEntry(
      '/api/v1/moderation/database/airlines',
      data,
      setError,
    );
    if (!entry) return;
    reset(defaultValues);
    setCreated(entry);
  };

  return (
    <DatabaseForm
      title="Add an airline"
      onSubmit={handleSubmit(onSubmit)}
      canSubmit={isValid}
      isSubmitting={isSubmitting}
      rootError={errors.root?.message}
      created={created}
    >
      <Input
        icon={faBuilding}
        type="text"
        placeholder="Finnair"
        id="airlineName"
        label="Name"
        required
        maxLength={255}
        {...register('name', {
          required: 'Airline name is required',
          validate: (value) => !!value.trim() || 'Airline name is required',
        })}
        message={errors.name?.message}
      />
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 min-w-0">
          <Input
            icon={faTag}
            type="text"
            placeholder="AY"
            id="airlineIata"
            label="IATA"
            required
            maxLength={2}
            className="uppercase"
            {...register('iata', {
              required: 'IATA code is required',
              pattern: {
                value: /^\s*[A-Za-z0-9]{2}\s*$/,
                message: 'IATA code must be 2 letters or digits',
              },
            })}
            message={errors.iata?.message}
          />
        </div>
        <div className="flex-1 min-w-0">
          <Input
            icon={faTag}
            type="text"
            placeholder="FIN"
            id="airlineIcao"
            label="ICAO"
            required
            maxLength={3}
            className="uppercase"
            {...register('icao', {
              required: 'ICAO code is required',
              pattern: {
                value: /^\s*[A-Za-z]{3}\s*$/,
                message: 'ICAO code must be 3 letters',
              },
            })}
            message={errors.icao?.message}
          />
        </div>
      </div>
      <Input
        icon={faTowerBroadcast}
        type="text"
        placeholder="FINNAIR"
        id="airlineCallsign"
        label="Callsign"
        hint="Radio callsign, saved in capital letters"
        maxLength={255}
        className="uppercase"
        {...register('callsign')}
        message={errors.callsign?.message}
      />
    </DatabaseForm>
  );
};

export default AirlineForm;
