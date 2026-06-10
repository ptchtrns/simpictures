'use client';

import ImageDisplay from './PictureDisplay';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import {
  faLocationDot,
  faPlane,
  faWalkieTalkie,
  faPuzzlePiece,
  faXmark,
  faPlaneDeparture,
  faPlaneArrival,
  faBuilding,
  faClock,
  faHashtag,
  faCheck,
  faComment,
  faNoteSticky,
  faShare,
  faCopy,
} from '@fortawesome/free-solid-svg-icons';

import { convertLocationPrefix } from '@simpictures/shared';
import ThemedReactSelect from '@/components/common/ThemedReactSelect';
import { locationTypes } from '@simpictures/shared';
import Input from '@/components/common/Input';
import ThemedReactAsyncSelect from '@/components/common/ThemedReactAsyncSelect';
import Textarea from '@/components/common/Textarea';
import { Button } from '@/components/common/Button';
import { generatePfpWithPreview } from '@/lib/utils/generatePfpWithPreview';
import { displayDate } from '@/lib/utils/displayDate';
import { RoundedButton } from '@/components/common/RoundedButton';
import WarningBlock from '@/components/common/WarningBlock';
import Select from '@/components/common/Select';
import FormMessage from '@/components/common/FormMessage';
import PictureFullscreen from './PictureFullscreen';
import BlockElement from '@/components/common/BlockElement';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { cn } from '@/lib/utils/cn';
import FormGroup from '@/components/common/FormGroup';
import { pgFullPicture } from '@/app/types/data/pgPicture';
import PictureAttributionModal from './PictureAttributionModal';
import { useAsyncSelectLoaders } from '@/lib/hooks/useAsyncSelectLoaders';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import StyledCheckbox from '@/components/common/Checkbox';
import { faMessage } from '@fortawesome/free-regular-svg-icons';

type SelectOption = { value: string; label: string };

type SubmissionFormInputs = {
  picture: number;
  aircraft: SelectOption;
  aircraftReg: string;
  airline?: SelectOption | null;
  departure: SelectOption | null;
  arrival: SelectOption | null;
  flightNumber?: string;
  callsign: string;
  blockTime: string;
  locationType: SelectOption;
  locationAirport: SelectOption | null;
  customLocation: string;
  description: string;
  addons: SelectOption[];
  screenerNotes: string;
  rejectionReason: string;
  action: 'accept' | 'reject' | 'edit';
};

type Airline = {
  name: string;
  iata: string;
  icao: string;
  callsign: string;
};

export default function SubmissionPictureCard({
  id,
  data,
}: {
  id: number;
  data: pgFullPicture;
}) {
  const {
    register,
    trigger,
    handleSubmit,
    setError,
    getValues,
    clearErrors,
    control,
    reset,
    formState: { errors, isSubmitSuccessful, isSubmitting },
  } = useForm<SubmissionFormInputs>({ mode: 'onChange' });

  const queryClient = useQueryClient();

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'addons',
  });

  const onSubmit = async (data: SubmissionFormInputs) => {
    const urls = {
      accept: '/api/v1/moderation/submission/accept',
      reject: '/api/v1/moderation/submission/reject',
      edit: '/api/v1/moderation/submission/edit',
    };

    const picturePayload = {
      picture: id,
      aircraft: data.aircraft.value,
      aircraftReg: data.aircraftReg,
      airline: data.airline?.value,
      departure: data.departure?.value,
      arrival: data.arrival?.value,
      flightNumber: data.flightNumber,
      callsign: data.callsign,
      blockTime: data.blockTime || '0000',
      locationType: data.locationType?.value,
      locationAirport: data.locationAirport?.value,
      customLocation: data.customLocation,
      description: data.description,
      addons: data.addons.map((addon) => addon.value),
      screenerNotes: data.screenerNotes,
    };

    const rejectPayload = {
      picture: id,
      screenerNotes: data.screenerNotes,
      rejectionReason: data.rejectionReason,
    };

    const payload = data.action === 'reject' ? rejectPayload : picturePayload;

    const res = await fetch(urls[data.action], {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const response = await res.json();
    if (response.fieldErrors) {
      Object.entries(response.fieldErrors).forEach(([field, message]) => {
        if (field) {
          setError(field as keyof SubmissionFormInputs, {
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
  };

  const [fullscreen, setFullscreen] = useState(false);
  const [attributionModal, setAttributionModal] = useState<boolean>(false);
  const [showGrid, setShowGrid] = useState(false);

  const locationType = useWatch({
    control,
    name: 'locationType',
  });

  const action = useWatch({
    control,
    name: 'action',
  });

  useEffect(() => {
    reset({
      description: data.description,
      aircraft: {
        value: data.aircraft_id
          ? data.aircraft_id.toString()
          : data.aircraft_name,
        label: data.aircraft_name,
      },
      aircraftReg: data.aircraft_registration,
      locationType: {
        value: data.location_prefix,
        label: convertLocationPrefix(data.location_prefix),
      },
      locationAirport: data.location_airport_id
        ? {
            value: data.location_airport_id.toString(),
            label: `${data.location_airport_icao} - ${data.location_airport_name}`,
          }
        : null,
      customLocation: data.location_string ?? '',
      addons: data.addons.map((a) => ({
        value: a.id ? a.id.toString() : a.name,
        label: a.name,
      })),
      departure: data.departure_airport_id
        ? {
            value: data.departure_airport_id.toString(),
            label: `${data.departure_airport_icao} - ${data.departure_airport_name}`,
          }
        : null,
      arrival: data.arrival_airport_id
        ? {
            value: data.arrival_airport_id.toString(),
            label: `${data.arrival_airport_icao} - ${data.arrival_airport_name}`,
          }
        : null,
      blockTime: data.flight_time?.toString().padStart(4, '0') ?? '',
      airline: data.airline_name
        ? {
            value: data.airline_id
              ? data.airline_id.toString()
              : data.airline_name,
            label: data.airline_name,
          }
        : null,
      callsign: data.callsign,
      flightNumber: data.flight_number ?? '',
      screenerNotes: data.notes ?? '',
    });
    if (!data.aircraft_id) {
      setError('aircraft', {
        type: 'manual',
        message: data.aircraft_name,
      });
    }
    if (!data.airline_id && data.airline_name) {
      setError('airline', {
        type: 'manual',
        message: data.airline_name,
      });
    }
    data.addons.map((addon, index) => {
      if (!addon.id) {
        setError(`addons.${index}`, {
          type: 'manual',
          message: addon.name,
        });
      }
    });
  }, [data, reset, setError]);

  const selectedAirlineId = useWatch({
    control,
    name: 'airline',
  });

  const { data: airlineInfo } = useQuery<Airline>({
    queryKey: ['airline', selectedAirlineId?.value],
    queryFn: async () => {
      return fetch(`/api/v1/data/airline/${selectedAirlineId?.value}`).then(
        (r) => r.json() as Promise<Airline>,
      );
    },
    enabled:
      !!selectedAirlineId?.value &&
      Number(selectedAirlineId?.value) != data.airline_id,
  });

  const displayedAirline =
    airlineInfo ??
    (data.airline_id
      ? {
          callsign: data.airline_callsign,
          icao: data.airline_icao,
          iata: data.airline_iata,
          name: data.airline_name,
        }
      : null);

  const {
    loadAirportOptions,
    loadAircraftOptions,
    loadAirlineOptions,
    loadAddonsOptions,
  } = useAsyncSelectLoaders(data?.flightsim_id);

  function openDiscordThread(url: string) {
    const deepLink = url.replace('https://', 'discord://');
    window.location.href = deepLink;
  }

  return (
    <>
      <PictureAttributionModal
        isOpen={attributionModal}
        setIsOpen={setAttributionModal}
        data={data}
      />
      <PictureFullscreen
        fullscreen={fullscreen}
        setFullscreen={setFullscreen}
        image={data.image}
        alt={`${convertLocationPrefix(data.location_prefix)} ${data.location_airport_icao ? data.location_airport_name + ' (' + data.location_airport_icao + ')' : data.location_string}`}
        aspectRatio={data.aspect_ratio}
        previewHash={data.preview_hash}
        noRounded
        storageVersion={data.storage_version}
      />
      <BlockElement id={id.toString()}>
        <form onSubmit={handleSubmit(onSubmit)}>
          <ImageDisplay
            image={data.image}
            alt={`${data.aircraft_registration || data.aircraft_code} ${convertLocationPrefix(data.location_prefix)} ${data.location_airport_icao ?? data.location_string}, screenshot by ${data.user_username}`}
            aspectRatio={data.aspect_ratio}
            isProcessing={false}
            storageVersion={data.storage_version}
            size="full"
            previewHash={data.preview_hash}
            onClick={() => setFullscreen(true)}
            showGrid={showGrid}
            noRounded
          />
          <div className="px-6 pt-6">
            <div className="flex flex-col sm:flex-row">
              <Link
                href={`/member/${data.user_username}`}
                className="flex flex-row group"
              >
                <div className="mr-4">
                  <div className="relative w-12.5 h-12.5 border border-sp-gray-200 dark:border-sp-gray-600 rounded-full">
                    <Image
                      {...generatePfpWithPreview(
                        data.user_pfp,
                        data.user_pfp_preview_hash,
                        data.user_pfp_storage_version,
                        'small',
                      )}
                      fill
                      alt={`${data.user_username}'s profile picture`}
                      quality={100}
                      className="rounded-full"
                    />
                  </div>
                </div>
                <div>
                  <span className="font-bold text-xl block whitespace-nowrap">
                    {data.user_username}
                  </span>
                  <span className="text-sp-gray-500 dark:text-sp-gray-400 text-sm block whitespace-nowrap">
                    {displayDate(new Date(data.created_at))}
                  </span>
                </div>
              </Link>
            </div>
          </div>
          <div className="p-6">
            <div className="flex flex-col flex-1 gap-4">
              <div className="flex flex-row w-full justify-end gap-4">
                {data.discord_queue_thread_url && (
                  <div
                    className="flex items-center cursor-pointer group gap-1"
                    onClick={() =>
                      openDiscordThread(data.discord_queue_thread_url as string)
                    }
                  >
                    <RoundedButton
                      icon={faMessage}
                      aria-label="Open discussion"
                    />
                    <span className="leading-10 text-sp-gray-500 dark:text-sp-gray-400 select-none px-1 text-sm">
                      Discussion
                    </span>
                  </div>
                )}
                <div
                  className="flex items-center cursor-pointer group gap-1"
                  onClick={() => {
                    navigator.clipboard.writeText(data.id.toString());
                  }}
                >
                  <RoundedButton icon={faCopy} aria-label="Copy ID" />
                  <span className="leading-10 text-sp-gray-500 dark:text-sp-gray-400 select-none px-1 text-sm">
                    Copy ID
                  </span>
                </div>
                <div
                  className="flex items-center cursor-pointer group gap-1"
                  onClick={() => {
                    setAttributionModal(true);
                  }}
                >
                  <RoundedButton icon={faShare} aria-label="Share" />
                  <span className="leading-10 text-sp-gray-500 dark:text-sp-gray-400 select-none px-1 text-sm">
                    Share
                  </span>
                </div>
              </div>
              <div>
                <StyledCheckbox
                  id="grid"
                  checked={showGrid}
                  onChange={(e) => setShowGrid(e.target.checked)}
                >
                  Show grid
                </StyledCheckbox>
              </div>
              <span className="font-bold">{data.flightsim_name}</span>
              <Textarea
                label="Description"
                icon={faPuzzlePiece}
                placeholder="Description"
                rows={5}
                id="description"
                {...register('description', {
                  maxLength: 1000,
                })}
                maxLength={1000}
              ></Textarea>
              <FormGroup
                title="Aircraft"
                className="flex flex-col sm:flex-row gap-4 p-4"
              >
                <div className="flex-2 min-w-0">
                  <Controller
                    name="aircraft"
                    control={control}
                    rules={{
                      required: 'Aircraft is required',
                    }}
                    render={({ field }) => (
                      <ThemedReactAsyncSelect
                        label="Aircraft"
                        required
                        id="aircraftSelect"
                        cacheOptions
                        loadOptions={loadAircraftOptions}
                        defaultOptions
                        icon={faPlane}
                        name="aircraft"
                        value={field.value}
                        onChange={(option) => {
                          field.onChange(option);
                          clearErrors('aircraft');
                        }}
                        placeholder="Toliss A321"
                        message={errors?.aircraft?.message}
                      />
                    )}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <Controller
                    name="aircraftReg"
                    control={control}
                    render={({ field }) => (
                      <Input
                        label="Aircraft reg"
                        icon={faPlane}
                        type="text"
                        placeholder="OH-LZG"
                        id="aircraftReg"
                        value={field.value ?? ''}
                        onChange={(e) => {
                          field.onChange(
                            e.target.value
                              .replace(/[^a-zA-Z0-9]/g, '')
                              .toUpperCase(),
                          );
                        }}
                        maxLength={10}
                        message={errors?.aircraftReg?.message}
                      />
                    )}
                  />
                </div>
              </FormGroup>
              <FormGroup title="Setup" className="flex flex-col gap-4 p-4">
                <div
                  className={cn(
                    'flex flex-col sm:flex-row',
                    locationType && 'gap-4',
                  )}
                >
                  <div className="flex-1 min-w-0">
                    <Controller
                      name="locationType"
                      control={control}
                      rules={{
                        required: 'Location type is required',
                      }}
                      render={({ field }) => (
                        <ThemedReactSelect
                          label="Location type"
                          required
                          id="locationType"
                          options={locationTypes}
                          icon={faLocationDot}
                          name="locationType"
                          value={field.value}
                          onChange={async (option) => {
                            field.onChange(option);
                            // Small delay to let the value update
                            setTimeout(() => {
                              trigger('locationAirport');
                              trigger('customLocation');
                            }, 0);
                          }}
                          placeholder="Cruising above"
                          message={errors?.locationType?.message}
                        />
                      )}
                    />
                  </div>
                  <div
                    className={cn(
                      'flex-1 min-w-0',
                      locationType && locationType.value != 'cruise'
                        ? 'block'
                        : 'hidden',
                    )}
                  >
                    <Controller
                      name="locationAirport"
                      control={control}
                      rules={{
                        validate: (value) => {
                          const currentLocationType = getValues('locationType');
                          if (
                            currentLocationType?.value &&
                            currentLocationType.value !== 'cruise' &&
                            !value
                          ) {
                            return 'Location airport is required';
                          }
                          return true;
                        },
                      }}
                      render={({ field }) => (
                        <ThemedReactAsyncSelect
                          label="Location ICAO"
                          required
                          id="locationAirportselect"
                          cacheOptions
                          loadOptions={loadAirportOptions}
                          defaultOptions
                          icon={faLocationDot}
                          name="locationAirport"
                          placeholder="EFHK - Helsinki Vantaa Airport"
                          value={field.value}
                          onChange={(option) => field.onChange(option)}
                          message={errors?.locationAirport?.message}
                        />
                      )}
                    />
                  </div>
                  <div
                    className={cn(
                      'flex-1 min-w-0',
                      locationType && locationType.value == 'cruise'
                        ? 'block'
                        : 'hidden',
                    )}
                  >
                    <Input
                      label="Custom location"
                      icon={faLocationDot}
                      type="text"
                      placeholder="Finland"
                      id="CustomLocation"
                      {...register('customLocation', {
                        validate: (value) => {
                          const currentLocationType = getValues('locationType');
                          if (
                            currentLocationType?.value === 'cruise' &&
                            !value
                          ) {
                            return 'Custom location is required';
                          }
                          return true;
                        },
                      })}
                      maxLength={100}
                      message={errors?.customLocation?.message}
                    />
                  </div>
                  {!locationType && <div className="flex-1 min-w-0"></div>}
                </div>
                {fields.map((field, index) => (
                  <div className="flex gap-4" key={field.id}>
                    <div className="grow">
                      <Controller
                        control={control}
                        name={`addons.${index}`}
                        render={({ field }) => (
                          <ThemedReactAsyncSelect
                            {...field}
                            label="Addons"
                            cacheOptions
                            loadOptions={loadAddonsOptions}
                            defaultOptions
                            icon={faPuzzlePiece}
                            placeholder="addon"
                            message={errors.addons?.[index]?.message}
                            onChange={(option) => {
                              field.onChange(option);
                              clearErrors(`addons.${index}`);
                            }}
                          />
                        )}
                      />
                    </div>

                    <RoundedButton
                      icon={faXmark}
                      onClick={() => remove(index)}
                      aria-label="Remove addon"
                      className="mt-8"
                    />
                  </div>
                ))}
                <ThemedReactAsyncSelect
                  cacheOptions
                  loadOptions={loadAddonsOptions}
                  defaultOptions
                  icon={faPuzzlePiece}
                  placeholder="New addon"
                  onChange={(selected) => {
                    if (!selected) return;
                    append(selected);
                  }}
                />
              </FormGroup>
              <FormGroup title="Route" className="flex flex-col gap-4 p-4">
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex-1 min-w-0">
                    <Controller
                      name="departure"
                      control={control}
                      render={({ field }) => (
                        <ThemedReactAsyncSelect
                          label="Departure"
                          id="departureSelect"
                          cacheOptions
                          loadOptions={loadAirportOptions}
                          defaultOptions
                          icon={faPlaneDeparture}
                          name="departure"
                          value={field.value}
                          onChange={(option) => field.onChange(option)}
                          placeholder="EFHK - Helsinki Vantaa Airport"
                          message={errors?.departure?.message}
                          isClearable
                        />
                      )}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <Controller
                      name="arrival"
                      control={control}
                      render={({ field }) => (
                        <ThemedReactAsyncSelect
                          label="Arrival"
                          id="arrivalSelect"
                          cacheOptions
                          loadOptions={loadAirportOptions}
                          defaultOptions
                          icon={faPlaneArrival}
                          name="arrival"
                          value={field.value}
                          onChange={(option) => field.onChange(option)}
                          placeholder="EFRO - Rovaniemi Airport"
                          className="flex-1"
                          message={errors?.arrival?.message}
                          isClearable
                        />
                      )}
                    />
                  </div>
                </div>
                <Controller
                  name="blockTime"
                  control={control}
                  render={({ field }) => (
                    <Input
                      label="Block time"
                      icon={faClock}
                      type="text"
                      placeholder="0000"
                      id="blockTime"
                      value={field.value ?? ''}
                      onChange={(e) => {
                        field.onChange(e.target.value.replace(/[^0-9]/g, ''));
                      }}
                      maxLength={4}
                      message={errors?.blockTime?.message}
                      onBlur={(e) => {
                        field.onChange(
                          !e.target.value.replace(/[^0-9]/g, '')
                            ? ''
                            : e.target.value
                                .replace(/[^0-9]/g, '')
                                .padStart(4, '0'),
                        );
                      }}
                    />
                  )}
                />
              </FormGroup>
              <FormGroup title="Airline" className="flex flex-col gap-4 p-4">
                <Controller
                  name="airline"
                  control={control}
                  render={({ field }) => (
                    <ThemedReactAsyncSelect
                      label="Airline"
                      id="airlineSelect"
                      cacheOptions
                      loadOptions={loadAirlineOptions}
                      defaultOptions
                      icon={faBuilding}
                      name="airline"
                      value={field.value}
                      onChange={async (option) => {
                        field.onChange(option);
                        clearErrors('airline');

                        if (option?.value) {
                          await queryClient.fetchQuery<Airline>({
                            queryKey: ['airline', option.value],
                            queryFn: async () => {
                              const res = await fetch(
                                `/api/v1/data/airline/${option.value}`,
                              );
                              if (!res.ok) throw new Error(res.statusText);
                              return res.json() as Promise<Airline>;
                            },
                          });
                        } else {
                          queryClient.removeQueries({ queryKey: ['airline'] });
                        }
                      }}
                      placeholder="Finnair"
                      message={errors?.airline?.message}
                      isClearable
                    />
                  )}
                />
                {displayedAirline && selectedAirlineId?.value && (
                  <WarningBlock className="my-2">
                    <h3>Airline information:</h3>
                    <p>
                      <b>Callsign:</b> {displayedAirline.callsign}
                    </p>
                    <p>
                      <b>ICAO:</b> {displayedAirline.icao}
                    </p>
                    <p>
                      <b>IATA:</b> {displayedAirline.iata}
                    </p>
                  </WarningBlock>
                )}
                <div className="flex flex-row gap-4">
                  <div className="flex-1 min-w-0">
                    <Controller
                      name="callsign"
                      control={control}
                      render={({ field }) => (
                        <Input
                          label="Callsign"
                          icon={faWalkieTalkie}
                          type="text"
                          placeholder="FIN1ZR"
                          value={field.value ?? ''}
                          onChange={(e) => {
                            field.onChange(
                              e.target.value
                                .replace(/[^a-zA-Z0-9]/g, '')
                                .toUpperCase(),
                            );
                          }}
                          id="callsign"
                          maxLength={10}
                          message={errors?.callsign?.message}
                        />
                      )}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <Controller
                      name="flightNumber"
                      control={control}
                      render={({ field }) => (
                        <Input
                          label="Flight number"
                          icon={faHashtag}
                          type="text"
                          placeholder="AY545"
                          id="flightNumber"
                          value={field.value ?? ''}
                          onChange={(e) => {
                            field.onChange(
                              e.target.value
                                .replace(/[^a-zA-Z0-9]/g, '')
                                .toUpperCase(),
                            );
                          }}
                          maxLength={8}
                          message={errors?.flightNumber?.message}
                        />
                      )}
                    />
                  </div>
                </div>
              </FormGroup>
              <FormGroup title="Moderation" className="flex flex-col gap-4 p-4">
                <Textarea
                  label="Screener notes"
                  icon={faNoteSticky}
                  placeholder="Notes"
                  rows={3}
                  id="notes"
                  {...register('screenerNotes')}
                  maxLength={1000}
                  message={errors.screenerNotes?.message}
                  defaultValue={data.notes}
                ></Textarea>
                <Select
                  label="Action"
                  id="action"
                  {...register('action', {
                    required: 'Action is required',
                    onChange: (e) => {
                      if (e.target.value == 'reject') {
                        setError('rejectionReason', {
                          message: 'Rejection reason is required',
                        });
                      } else {
                        clearErrors('rejectionReason');
                      }
                    },
                  })}
                >
                  <option value="edit">Save updates</option>
                  <option value="reject">Reject</option>
                  <option value="accept">Accept</option>
                </Select>
                <div className={`${action !== 'reject' && 'hidden'}`}>
                  <Textarea
                    label="Rejection reason"
                    icon={faComment}
                    placeholder="Not centered..."
                    rows={3}
                    id="rejectionReason"
                    {...register('rejectionReason')}
                    maxLength={800}
                    message={errors.rejectionReason?.message}
                    withCount
                  ></Textarea>
                </div>
                {(!isSubmitSuccessful || action == 'edit') && (
                  <Button
                    icon={faCheck}
                    text={isSubmitting ? 'Submitting...' : 'Submit'}
                    className="flex-1"
                    variant="blue"
                    submit
                    disabled={isSubmitting || Object.keys(errors).length > 0}
                  />
                )}
              </FormGroup>
            </div>
            {errors.root && <FormMessage>{errors.root.message}</FormMessage>}
          </div>
        </form>
      </BlockElement>
    </>
  );
}
