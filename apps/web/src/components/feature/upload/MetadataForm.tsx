'use client';

import { Activity, useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import Markdown from 'react-markdown';
import Textarea from '@/components/common/Textarea';
import Input from '@/components/common/Input';
import {
  faPlay,
  faPlane,
  faBuilding,
  faPlaneDeparture,
  faPlaneArrival,
  faWalkieTalkie,
  faHashtag,
  faLocationDot,
  faClock,
  faPuzzlePiece,
  faAlignLeft,
  faTag,
  faStamp,
  faPaperPlane,
  faTrashCan,
  faChartSimple,
  faTableCells,
  faCrosshairs,
} from '@fortawesome/free-solid-svg-icons';
import { pictureCategories } from '@simpictures/shared';
import {
  categoryOptionGroups,
  getSubcategoryLabel,
  isAircraftRequired,
  isLocationRequired,
  parseCategoryOptionValue,
  toCategoryOptionValue,
} from '@/lib/utils/pictureCategoryFields';
import FormMessage from '@/components/common/FormMessage';
import { ThemedLink } from '@/components/common/ThemedLink';
import Select from '@/components/common/Select';
import WarningBlock from '@/components/common/WarningBlock';
import { Controller } from 'react-hook-form';
import FormGroup from '@/components/common/FormGroup';
import { useAsyncSelectLoaders } from '@/lib/hooks/useAsyncSelectLoaders';
import { useMutation, useQuery } from '@tanstack/react-query';
import { usePictureCache } from '@/components/feature/picture/usePictureCache';
import { PictureRow } from '@/db/queries/pictures';
import { ApiResponse } from '@/types/response';
import PictureDisplay from '@/components/feature/picture/PictureDisplay';
import BlockElement from '@/components/common/BlockElement';
import { Button } from '@/components/common/Button';
import SearchableSelect from '@/components/common/SearchableSelect';
import PictureWatermarkModal from '@/components/feature/picture/PictureWatermarkModal';
import PictureWatermarkSuccessModal from '@/components/feature/picture/PictureWatermarkSuccessModal';
import PictureHistogramPanel from '@/components/feature/picture/PictureHistogramPanel';
import PictureToolbar, {
  PictureToolbarItem,
} from '@/components/feature/picture/PictureToolbar';
import { useProcessingRefresh } from '@/lib/hooks/useProcessingRefresh';
import {
  CUSTOM_ADDON_PREFIX,
  toAddonPayloadValue,
} from '@/lib/utils/addonPayload';

type SelectOption = { value: string; label: string };

type MetadataFormInputs = {
  flightsim: SelectOption | null;
  // Category and subcategory picked together
  category: SelectOption | null;
  locationType: 'airport' | 'custom';
  locationAirport: SelectOption | null;
  customLocation: string;
  aircraft: SelectOption | null;
  aircraftCustom: string | null;
  aircraftReg: string;
  addons: SelectOption[];
  airline: SelectOption | null;
  airlineCustom: string | null;
  departure: SelectOption | null;
  arrival: SelectOption | null;
  blockTime: string;
  flightNumber: string;
  callsign: string;
  description: string;
  license: string;
};

const toOption = (
  value: string | number | null | undefined,
  label: string | null | undefined,
): SelectOption | null =>
  value != null
    ? { value: String(value), label: label ?? String(value) }
    : null;

function buildDefaultValues(data: PictureRow): MetadataFormInputs {
  return {
    flightsim: toOption(data.flightsimId, data.flightsimName),
    category:
      data.category && data.subcategory
        ? toOption(
            toCategoryOptionValue(data.category, data.subcategory),
            getSubcategoryLabel(data.category, data.subcategory),
          )
        : null,
    // Default to the airport/carrier picker unless a custom location was saved
    locationType:
      data.locationString && !data.locationAirportId ? 'custom' : 'airport',
    locationAirport: data.locationAirportId
      ? toOption(
          data.locationAirportId,
          `${data.locationAirportIcao} - ${data.locationAirportName}`,
        )
      : null,
    customLocation: data.locationString ?? '',
    aircraft: data.aircraftId
      ? toOption(data.aircraftId, data.aircraftName)
      : null,
    aircraftCustom: !data.aircraftId ? (data.aircraftName ?? null) : null,
    aircraftReg: data.aircraftRegistration ?? '',
    addons: data.addons.map((addon) =>
      toOption(addon.id ?? addon.name, addon.name)!,
    ),
    airline: data.airlineId ? toOption(data.airlineId, data.airlineName) : null,
    airlineCustom: !data.airlineId ? (data.airlineName ?? null) : null,
    departure: data.departureAirportId
      ? toOption(
          data.departureAirportId,
          `${data.departureAirportIcao} - ${data.departureAirportName}`,
        )
      : null,
    arrival: data.arrivalAirportId
      ? toOption(
          data.arrivalAirportId,
          `${data.arrivalAirportIcao} - ${data.arrivalAirportName}`,
        )
      : null,
    blockTime:
      data.flightTime != null ? String(data.flightTime).padStart(4, '0') : '',
    flightNumber: data.flightNumber ?? '',
    callsign: data.callsign ?? '',
    description: data.description ?? '',
    license: data.license ?? '',
  };
}

function buildMetadataPayload(values: MetadataFormInputs) {
  const picked = values.category
    ? parseCategoryOptionValue(values.category.value)
    : undefined;
  return {
    flightsim: values.flightsim?.value,
    category: picked?.category,
    subcategory: picked?.subcategory,
    aircraft: values.aircraft?.value,
    aircraftCustom: values.aircraftCustom || undefined,
    aircraftReg: values.aircraftReg,
    airline: values.airline?.value,
    airlineCustom: values.airlineCustom || undefined,
    departure: values.departure?.value,
    arrival: values.arrival?.value,
    flightNumber: values.flightNumber,
    callsign: values.callsign,
    blockTime: values.blockTime ?? null,
    locationAirport:
      values.locationType === 'airport'
        ? values.locationAirport?.value
        : undefined,
    customLocation:
      values.locationType === 'custom' ? values.customLocation : undefined,
    addons: values.addons.map((addon) => toAddonPayloadValue(addon.value)),
    description: values.description,
    license: values.license || undefined,
  };
}

// Server errors of the subcategory belong to the combined category picker.
const toFormField = (field: string) =>
  (field === 'subcategory' ? 'category' : field) as keyof MetadataFormInputs;

// Drafts save themselves this long after the last change.
const AUTOSAVE_DELAY_MS = 1500;

const MetadataForm = ({ data }: { data: PictureRow }) => {
  const {
    control,
    register,
    setValue,
    getValues,
    watch,
    trigger,
    setError,
    formState: { errors },
  } = useForm<MetadataFormInputs>({
    mode: 'onChange',
    defaultValues: buildDefaultValues(data),
  });

  const router = useRouter();
  const { invalidatePictures } = usePictureCache();
  const isEditable = data.status === 'draft' || data.status === 'processing';

  const saveMutation = useMutation({
    mutationFn: async (values: MetadataFormInputs) => {
      const res = await fetch(`/api/v1/pictures/${data.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildMetadataPayload(values)),
      });
      const body: ApiResponse = await res.json();
      if (!res.ok) {
        if (body.fieldErrors) {
          Object.entries(body.fieldErrors).forEach(([field, message]) => {
            setError(toFormField(field), {
              type: 'server',
              message,
            });
          });
        }
        throw new Error(body.message ?? 'Error saving draft');
      }
      return body;
    },
    onSuccess: () => invalidatePictures(),
  });

  /*
   * Saves run one after another and read the values when they start, so an
   * older save never lands last. The server refuses saves while the picture
   * is processing, so changes made then wait until it is a draft again.
   */
  const canAutosave = data.status === 'draft';
  const saveQueue = useRef<Promise<unknown>>(Promise.resolve());
  const autosaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unsavedChanges = useRef(false);

  const autosave = useCallback(() => {
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    autosaveTimer.current = null;
    unsavedChanges.current = false;
    saveQueue.current = saveQueue.current.then(() =>
      saveMutation.mutateAsync(getValues()).catch(() => undefined),
    );
  }, [saveMutation.mutateAsync, getValues]);

  useEffect(() => {
    const { unsubscribe } = watch(() => {
      unsavedChanges.current = true;
      if (!canAutosave) return;
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
      autosaveTimer.current = setTimeout(autosave, AUTOSAVE_DELAY_MS);
    });
    if (canAutosave && unsavedChanges.current) autosave();
    return unsubscribe;
  }, [watch, canAutosave, autosave]);

  // Leaving the page before the delay is up still saves
  const autosaveRef = useRef(autosave);
  useEffect(() => {
    autosaveRef.current = autosave;
  }, [autosave]);
  useEffect(
    () => () => {
      if (autosaveTimer.current) autosaveRef.current();
    },
    [],
  );

  const cancelAutosave = () => {
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    autosaveTimer.current = null;
    unsavedChanges.current = false;
  };

  const submitMutation = useMutation({
    mutationFn: async (values: MetadataFormInputs) => {
      const res = await fetch(`/api/v1/pictures/${data.id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildMetadataPayload(values)),
      });
      const body: ApiResponse = await res.json();
      if (!res.ok) {
        if (body.fieldErrors) {
          Object.entries(body.fieldErrors).forEach(([field, message]) => {
            setError(toFormField(field), {
              type: 'server',
              message,
            });
          });
        }
        throw new Error(body.message ?? 'Error submitting picture');
      }
      return body;
    },
    onSuccess: () => {
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = `/picture/preview/${data.previewUuid}`;
    },
  });

  const removeMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/v1/pictures/${data.id}/remove`, {
        method: 'DELETE',
      });
      const body: ApiResponse = await res.json();
      if (!res.ok) throw new Error(body.message ?? 'Error removing picture');
      return body;
    },
    onSuccess: () => {
      router.refresh();
      invalidatePictures();
      router.push('/upload');
    },
  });

  const handleRemove = () => {
    cancelAutosave();
    removeMutation.reset();
    removeMutation.mutate();
  };

  const handleSubmitToQueue = async () => {
    submitMutation.reset();
    const valid = await trigger();
    if (!valid) return;
    // Submitting sends the values itself, a save landing after it would fail
    cancelAutosave();
    await saveQueue.current;
    submitMutation.mutate(getValues());
  };

  const [watermarkModal, setWatermarkModal] = useState(false);
  const [watermarkSuccessModal, setWatermarkSuccessModal] = useState(false);
  const [hasWatermark, setHasWatermark] = useState(!!data.watermark);
  const [showHistogram, setShowHistogram] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [showLevelLines, setShowLevelLines] = useState(false);

  const toolbarItems: PictureToolbarItem[] = [
    ...(!hasWatermark && data.status === 'draft'
      ? [
          {
            key: 'watermark',
            icon: faStamp,
            label: 'Add watermark',
            onClick: () => setWatermarkModal(true),
          },
        ]
      : []),
    {
      key: 'histogram',
      icon: faChartSimple,
      label: 'Histogram',
      onClick: () => setShowHistogram((prev) => !prev),
      active: showHistogram,
    },
    {
      key: 'grid',
      icon: faTableCells,
      label: 'Grid',
      onClick: () => setShowGrid((prev) => !prev),
      active: showGrid,
    },
    {
      key: 'levelLines',
      icon: faCrosshairs,
      label: 'Level lines',
      onClick: () => setShowLevelLines((prev) => !prev),
      active: showLevelLines,
    },
  ];

  const { data: flightsims = [] } = useQuery({
    queryKey: ['flightsims'],
    queryFn: async () => {
      const data = await fetch('/api/v1/data/flightsims')
        .then((r) => r.json())
        .then((res) => res.data);
      return data.map(
        ({
          id: value,
          name: label,
          shortName,
          developerName,
        }: {
          id: string;
          name: string;
          shortName: string;
          developerName: string;
        }) => ({
          value,
          label,
          details: [developerName, shortName.toUpperCase()],
        }),
      );
    },
  });

  const flightsimValue = useWatch({ control, name: 'flightsim' });
  const categoryValue = useWatch({ control, name: 'category' });
  const { category, subcategory } = categoryValue
    ? parseCategoryOptionValue(categoryValue.value)
    : {};
  const license = useWatch({ control, name: 'license' });
  const locationType = useWatch({ control, name: 'locationType' });
  const aircraftCustomValue = useWatch({ control, name: 'aircraftCustom' });
  const airlineCustomValue = useWatch({ control, name: 'airlineCustom' });

  const previousFlightsimValue = useRef(flightsimValue);
  useEffect(() => {
    if (previousFlightsimValue.current?.value !== flightsimValue?.value) {
      setValue('aircraft', null);
      setValue('aircraftCustom', null);
      setValue('addons', []);
    }
    previousFlightsimValue.current = flightsimValue;
  }, [flightsimValue, setValue]);

  const previousCategory = useRef(category);
  useEffect(() => {
    if (previousCategory.current !== category) {
      if (category == 'airport') {
        setValue('locationType', 'airport');
      }
      trigger('flightsim');
      trigger('category');
      trigger('aircraft');
      trigger('aircraftReg');
      trigger('license');
    }
    previousCategory.current = category;
  }, [category, setValue, trigger]);

  useEffect(() => {
    trigger('locationAirport');
    trigger('customLocation');
  }, [category, subcategory, trigger]);

  const aircraftRequired = category && isAircraftRequired(category);
  const locationRequired = category && isLocationRequired(category);
  const categoryDefinition = pictureCategories.find(
    (cat) => cat.value === category,
  );

  const {
    loadAirportOptions,
    loadAircraftOptions,
    loadAirlineOptions,
    loadAddonsOptions,
  } = useAsyncSelectLoaders(
    flightsimValue?.value ? Number(flightsimValue?.value) : undefined,
  );

  useProcessingRefresh(data.status === 'processing');

  return (
    <BlockElement className="overflow-visible!">
      <PictureWatermarkModal
        isOpen={watermarkModal}
        setIsOpen={setWatermarkModal}
        data={data}
        onApply={() => {
          setHasWatermark(true);
          setWatermarkSuccessModal(true);
        }}
      />
      <PictureWatermarkSuccessModal
        isOpen={watermarkSuccessModal}
        setIsOpen={setWatermarkSuccessModal}
      />
      <PictureDisplay
        image={data.image}
        alt="Image preview"
        aspectRatio={data.aspectRatio}
        previewHash={data.previewHash}
        storageVersion={data.storageVersion}
        isProcessing={data.status === 'processing'}
        size="full"
        showGrid={showGrid}
        showLevelLines={showLevelLines}
      />
      <div className="p-6 flex flex-col gap-6">
        <h2>Enter metadata</h2>
        <PictureToolbar items={toolbarItems} />
        {showHistogram && <PictureHistogramPanel pictureId={data.id} />}
        <div className="flex flex-col gap-6">
          <FormGroup title="Picture Setup" className="flex flex-col gap-4 p-4">
            <div className="flex flex-col lg:flex-row gap-4 w-full">
              <div className="flex-1 min-w-0">
                <Controller
                  name="flightsim"
                  control={control}
                  rules={{
                    required: 'Flight simulator is required',
                  }}
                  render={({ field }) => (
                    <SearchableSelect
                      label="Flight simulator"
                      required
                      id="flightsimSelect"
                      options={flightsims}
                      icon={faPlay}
                      name="flightsim"
                      value={field.value}
                      onChange={(option) => field.onChange(option)}
                      placeholder="X-Plane 12"
                      message={errors?.flightsim?.message}
                    />
                  )}
                />
              </div>
              <div className="flex-1 min-w-0">
                <Controller
                  name="category"
                  control={control}
                  rules={{
                    required: 'Category is required',
                  }}
                  render={({ field }) => (
                    <SearchableSelect
                      label="Category"
                      required
                      id="categorySelect"
                      options={categoryOptionGroups}
                      icon={faTag}
                      name="category"
                      value={field.value}
                      onChange={(option) => field.onChange(option)}
                      placeholder="Cruise"
                      message={errors?.category?.message}
                      hint="Choose the subcategory that best fits your picture. Note that some categories have stricter requirements than others."
                    />
                  )}
                />
              </div>
            </div>
            <Activity mode={categoryDefinition ? 'visible' : 'hidden'}>
              <WarningBlock variation="info">
                <Markdown
                  components={{
                    p: ({ children }) => <p>{children}</p>,
                    ul: ({ children }) => (
                      <ul className="list-disc pl-5 mt-1">{children}</ul>
                    ),
                    strong: ({ children }) => (
                      <strong className="font-semibold">{children}</strong>
                    ),
                  }}
                >
                  {categoryDefinition
                    ? `**${categoryDefinition.label}**\n\n${categoryDefinition.description}`
                    : ''}
                </Markdown>
              </WarningBlock>
            </Activity>
            <Activity
              mode={flightsimValue && categoryValue ? 'visible' : 'hidden'}
            >
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1 min-w-0">
                  <Select
                    label="Location type"
                    {...register('locationType', {
                      onChange: () => {
                        setTimeout(() => {
                          trigger('locationAirport');
                          trigger('customLocation');
                        }, 0);
                      },
                    })}
                    required={!!locationRequired}
                  >
                    <option value="airport">Airport/Carrier</option>
                    {category && category != 'airport' && (
                      <option value="custom">Somewhere else</option>
                    )}
                  </Select>
                </div>
                <Activity
                  mode={locationType == 'airport' ? 'visible' : 'hidden'}
                >
                  <div className="flex-2 min-w-0">
                    <Controller
                      name="locationAirport"
                      control={control}
                      rules={{
                        validate: (value) => {
                          if (
                            locationRequired &&
                            !value?.value &&
                            locationType == 'airport'
                          ) {
                            return 'Location airport is required';
                          }
                          return true;
                        },
                      }}
                      render={({ field }) => (
                        <SearchableSelect
                          label="Location ICAO"
                          required={
                            !!locationRequired && locationType == 'airport'
                          }
                          isClearable={!locationRequired}
                          id="locationAirportselect"
                          loadOptions={loadAirportOptions}
                          icon={faLocationDot}
                          name="locationAirport"
                          placeholder="EFHK - Helsinki Vantaa Airport"
                          value={field.value}
                          onChange={(option) => field.onChange(option)}
                          message={errors?.locationAirport?.message}
                          hint="Where picture taken"
                        />
                      )}
                    />
                  </div>
                </Activity>
                <Activity
                  mode={locationType != 'airport' ? 'visible' : 'hidden'}
                >
                  <div className="flex-2 min-w-0">
                    <Input
                      label="Other location"
                      icon={faLocationDot}
                      type="text"
                      placeholder="Finland"
                      id="CustomLocation"
                      {...register('customLocation', {
                        validate: (value) => {
                          if (
                            locationRequired &&
                            !value &&
                            locationType == 'custom'
                          ) {
                            return 'Location is required';
                          }
                          return true;
                        },
                      })}
                      required={!!locationRequired && locationType == 'custom'}
                      maxLength={100}
                      message={errors?.customLocation?.message}
                      hint="Where picture taken"
                    />
                  </div>
                </Activity>
                {!categoryValue ||
                  (!flightsimValue && <div className="flex-1 min-w-0"></div>)}
              </div>
              <div className="flex flex-col sm:flex-row gap-4 w-full">
                <div className="flex-2 min-w-0">
                  <Controller
                    name="aircraft"
                    control={control}
                    rules={{
                      validate: (value) => {
                        const hasAircraft =
                          !!value?.value || !!aircraftCustomValue;
                        if (aircraftRequired && !hasAircraft) {
                          return 'Aircraft is required';
                        }
                        if (!hasAircraft && getValues('aircraftReg')) {
                          return 'Aircraft is required when aircraft registration is set';
                        }
                        return true;
                      },
                    }}
                    render={({ field }) => (
                      <SearchableSelect
                        label="Aircraft"
                        required={!!aircraftRequired}
                        isClearable={!aircraftRequired}
                        id="aircraftSelect"
                        loadOptions={loadAircraftOptions}
                        icon={faPlane}
                        name="aircraft"
                        value={
                          field.value ??
                          (aircraftCustomValue
                            ? {
                                value: aircraftCustomValue,
                                label: `Custom: ${aircraftCustomValue}`,
                              }
                            : null)
                        }
                        onChange={(option) => {
                          setValue('aircraftCustom', null);
                          field.onChange(option);
                          setTimeout(() => trigger('aircraftReg'), 0);
                        }}
                        onCreateOption={(value: string) => {
                          field.onChange(null);
                          setValue('aircraftCustom', value);
                          setTimeout(() => trigger('aircraftReg'), 0);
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
                    rules={{
                      validate: (value) => {
                        if (aircraftRequired && !value)
                          return 'Aircraft registration is required';
                        if (
                          !value &&
                          (getValues('aircraft')?.value ||
                            getValues('aircraftCustom'))
                        ) {
                          return 'Aircraft registration is required when aircraft is set';
                        }
                        return true;
                      },
                    }}
                    render={({ field }) => (
                      <Input
                        label="Aircraft reg"
                        required={!!aircraftRequired}
                        icon={faPlane}
                        type="text"
                        placeholder="OH-LZG"
                        id="aircraftReg"
                        value={field.value}
                        onChange={(e) => {
                          field.onChange(
                            e.target.value
                              .replace(/[^a-zA-Z0-9-]/g, '')
                              .toUpperCase(),
                          );
                          setTimeout(() => trigger('aircraft'), 0);
                        }}
                        maxLength={10}
                        message={errors?.aircraftReg?.message}
                        hint="Registration or tail number of aircraft, e.g. OH-LZG"
                      />
                    )}
                  />
                </div>
              </div>
              <Controller
                name="addons"
                control={control}
                render={({ field }) => (
                  <SearchableSelect
                    label="Addons"
                    id="addonsSelect"
                    loadOptions={loadAddonsOptions}
                    icon={faPuzzlePiece}
                    name="addons"
                    isMulti={true}
                    placeholder="List only visible addons"
                    message={errors?.addons?.message}
                    value={field.value}
                    onChange={(options) => field.onChange(options)}
                    hint="Only list addons that are visible in or affect the screenshot. Aircraft addons should be specified separately in the Aircraft field above."
                    onCreateOption={(selected: string) => {
                      const currentValue = Array.isArray(field.value)
                        ? field.value
                        : [];
                      field.onChange([
                        ...currentValue,
                        {
                          label: `${CUSTOM_ADDON_PREFIX}${selected}`,
                          value: `${CUSTOM_ADDON_PREFIX}${selected}`,
                        },
                      ]);
                    }}
                  />
                )}
              />
            </Activity>
          </FormGroup>
          <Activity
            mode={flightsimValue && categoryValue ? 'visible' : 'hidden'}
          >
            <FormGroup title="Flight" className="flex flex-col gap-4 p-4">
              <div className="flex flex-col lg:flex-row gap-4">
                <div className="flex-1 min-w-0">
                  <Controller
                    name="airline"
                    control={control}
                    render={({ field }) => (
                      <SearchableSelect
                        label="Airline"
                        id="airlineSelect"
                        loadOptions={loadAirlineOptions}
                        icon={faBuilding}
                        name="airline"
                        value={
                          field.value ??
                          (airlineCustomValue
                            ? {
                                value: airlineCustomValue,
                                label: `Custom: ${airlineCustomValue}`,
                              }
                            : null)
                        }
                        onChange={(option) => {
                          setValue('airlineCustom', null);
                          field.onChange(option);
                        }}
                        onCreateOption={(value: string) => {
                          field.onChange(null);
                          setValue('airlineCustom', value);
                        }}
                        placeholder="Finnair"
                        message={errors?.airline?.message}
                        hint="The airline operating the flight, not the owner of the aircraft or its livery. E.g. a leased aircraft still in its previous airline's livery goes under the airline now flying it."
                        isClearable
                      />
                    )}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <Controller
                    name="departure"
                    control={control}
                    render={({ field }) => (
                      <SearchableSelect
                        label="Departure"
                        id="departureSelect"
                        loadOptions={loadAirportOptions}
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
                      <SearchableSelect
                        label="Arrival"
                        id="arrivalSelect"
                        loadOptions={loadAirportOptions}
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
              <div className="flex flex-col lg:flex-row gap-4">
                <div className="flex-1 min-w-0">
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
                        value={field.value}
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
                        hint="Flight time, measured from gate to gate"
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
                        value={field.value}
                        onChange={(e) => {
                          field.onChange(
                            e.target.value
                              .replace(/[^a-zA-Z0-9]/g, '')
                              .toUpperCase(),
                          );
                        }}
                        maxLength={8}
                        message={errors?.flightNumber?.message}
                        hint="Commercial flight number, e.g. AY545"
                      />
                    )}
                  />
                </div>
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
                        value={field.value}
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
                        hint="ATC callsign, e.g. FIN1ZR"
                      />
                    )}
                  />
                </div>
              </div>
            </FormGroup>
            <Textarea
              label="Description"
              icon={faAlignLeft}
              placeholder="Write a description"
              id="description"
              {...register('description')}
              rows={4}
              maxLength={1000}
              message={errors?.description?.message}
            />
            <div>
              <Select
                label="License"
                id="licenseChoose"
                {...register('license', {
                  required: 'License is required',
                })}
                message={errors?.license?.message}
                required
                hint="Controls how others may use your picture after publish"
              >
                <option disabled value="">
                  Select a license
                </option>
                <option value="All Rights Reserved">All Rights Reserved</option>
                <option value="CC BY-ND 4.0">Creative Commons BY-ND 4.0</option>
              </Select>
            </div>
            {license === 'All Rights Reserved' && (
              <WarningBlock>
                <h3 className="font-bold my-2">All Rights Reserved</h3>
                <p className="my-2">
                  The image cannot be copied or redistributed without the
                  author&apos;s explicit permission. Sharing the URL to the
                  image on the website is allowed, and other websites and apps
                  may display it through the SimPictures public API, linked and
                  attributed to you.
                </p>
              </WarningBlock>
            )}
            {license === 'CC BY-ND 4.0' && (
              <WarningBlock>
                <h3 className="font-bold my-2">Creative Commons BY-ND 4.0</h3>
                <p className="my-2">
                  The image may be copied and distributed for any purpose,
                  including commercial use, provided attribution is given. Learn
                  more about this license here:{' '}
                  <ThemedLink
                    withIcon
                    href="https://creativecommons.org/licenses/by-nd/4.0/"
                    isExternal
                  >
                    Creative Commons BY-ND 4.0
                  </ThemedLink>
                  .
                </p>
              </WarningBlock>
            )}
            <div>
              {errors?.root && (
                <FormMessage type="error">{errors.root.message}</FormMessage>
              )}
            </div>
          </Activity>
        </div>
        {!isEditable && (
          <WarningBlock>
            <p>
              This picture has already been submitted and can no longer be
              edited here.
            </p>
          </WarningBlock>
        )}
        {isEditable && (
          <div className="flex flex-col gap-2">
            <div className="flex gap-4">
              <Button
                icon={faPaperPlane}
                text={submitMutation.isPending ? 'Submitting...' : 'Submit'}
                variant="green"
                onClick={handleSubmitToQueue}
                // Watermark ingest puts the picture back to 'draft' when it
                // finishes, so submitting mid-processing would pull it straight
                // back out of the queue.
                disabled={
                  saveMutation.isPending ||
                  submitMutation.isPending ||
                  data.status === 'processing'
                }
              />
              <Button
                icon={faTrashCan}
                text={removeMutation.isPending ? 'Removing...' : 'Remove'}
                variant="red"
                onClick={handleRemove}
                disabled={
                  saveMutation.isPending ||
                  submitMutation.isPending ||
                  removeMutation.isPending
                }
              />
            </div>
            {data.status === 'processing' && (
              <p
                aria-live="polite"
                className="text-sp-gray-500 dark:text-sp-gray-400"
              >
                The picture is being processed. You can submit it once
                processing is done.
              </p>
            )}
            {data.status === 'draft' && (
              <p
                aria-live="polite"
                className="text-sp-gray-500 dark:text-sp-gray-400"
              >
                {saveMutation.isPending
                  ? 'Saving changes...'
                  : 'Changes are saved automatically.'}
              </p>
            )}
            {saveMutation.isError && (
              <FormMessage type="error">
                {saveMutation.error.message}
              </FormMessage>
            )}
            {submitMutation.isError && (
              <FormMessage type="error">
                {submitMutation.error.message}
              </FormMessage>
            )}
            {removeMutation.isError && (
              <FormMessage type="error">
                {removeMutation.error.message}
              </FormMessage>
            )}
          </div>
        )}
      </div>
    </BlockElement>
  );
};

export default MetadataForm;
