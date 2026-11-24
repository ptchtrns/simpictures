'use client';

import PictureDisplay from '../picture/PictureDisplay';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Activity, Fragment, useContext, useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { usePictureCache } from '@/components/feature/picture/usePictureCache';
import { ApiResponse } from '@/types/response';

import {
  faLocationDot,
  faPlane,
  faWalkieTalkie,
  faPuzzlePiece,
  faPlaneDeparture,
  faPlaneArrival,
  faBuilding,
  faClock,
  faHashtag,
  faCheck,
  faNoteSticky,
  faShare,
  faCopy,
  faChartSimple,
  faTag,
  faWandMagicSparkles,
  faTriangleExclamation,
  faCircleQuestion,
  faPen,
  faPlus,
  faMagnifyingGlass,
  faCamera,
  faPlaneCircleCheck,
  faDatabase,
  faClockRotateLeft,
  faLocationCrosshairs,
  faTableCells,
  faCrosshairs,
  faEye,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import {
  CUSTOM_REJECTION_REASON_ID,
  CUSTOM_REJECTION_REASON_MAX_LENGTH,
  getPictureTitle,
  getRejectionReasonLabel,
  pictureCategories,
  PictureCategoryValue,
  rejectionReasonGroups,
} from '@simpictures/shared';
import {
  getSubcategoryOptions,
  getSubcategoryLabel,
  findSubcategoryLabel,
  isLocationRequired,
  isAircraftRequired,
} from '@/lib/utils/pictureCategoryFields';
import Input from '@/components/common/Input';
import Textarea from '@/components/common/Textarea';
import { Button } from '@/components/common/Button';
import { generatePfpWithPreview } from '@/lib/utils/generatePfpWithPreview';
import { displayDate } from '@/lib/utils/displayDate';
import { displayTimestamp } from '@/lib/utils/displayTimestamp';
import { RoundedButton } from '@/components/common/RoundedButton';
import WarningBlock from '@/components/common/WarningBlock';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLinkOption,
} from '@/components/common/Dropdown';
import Select from '@/components/common/Select';
import FormMessage from '@/components/common/FormMessage';
import PictureFullscreen from '../picture/PictureFullscreen';
import BlockElement from '@/components/common/BlockElement';
import { Controller, useForm, useWatch } from 'react-hook-form';
import FormGroup from '@/components/common/FormGroup';
import type { PictureRow } from '@/db/queries/pictures';
import PictureAttributionModal from '../picture/PictureAttributionModal';
import PictureHistogramPanel from '../picture/PictureHistogramPanel';
import PictureToolbar, { PictureToolbarItem } from '../picture/PictureToolbar';
import { useAsyncSelectLoaders } from '@/lib/hooks/useAsyncSelectLoaders';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import StyledCheckbox from '@/components/common/Checkbox';
import Tooltip from '@/components/common/Tooltip';
import SearchableSelect from '@/components/common/SearchableSelect';
import { faMessage } from '@fortawesome/free-regular-svg-icons';
import { AuthContext } from '@/components/layout/AuthWrapper';
import {
  sessionUserIsAdmin,
  sessionUserIsDatabaseManager,
  sessionUserIsScreener,
  sessionUserIsSeniorScreener,
} from '@/lib/utils/authPredicates';
import LlmPromptMenu from './LlmPromptMenu';
import AirlineFormModal from './database/AirlineFormModal';
import ScreeningCrossCheck from './ScreeningCrossCheck';
import { REPORTS_QUERY_KEY } from './Reports';

type SelectOption = { value: string; label: string };
type CategoryOption = { value: PictureCategoryValue; label: string };

type SubmissionFormInputs = {
  picture: number;
  aircraft: SelectOption | null;
  aircraftReg: string;
  airline?: SelectOption | null;
  departure: SelectOption | null;
  arrival: SelectOption | null;
  flightNumber?: string;
  callsign: string;
  blockTime: string;
  subcategory: SelectOption | null;
  locationType: string;
  locationAirport: SelectOption | null;
  customLocation: string;
  description: string;
  addons: SelectOption[];
  screenerNotes: string;
  rejectionReasons: string[];
  customReason: string;
  ignoreOtherReasons: boolean;
  force: boolean;
  category: CategoryOption | null;
  action: 'accept' | 'reject' | 'edit' | 'adminEdit' | 'escalate' | 'skip';
};

const ADMIN_DONE_MESSAGES: Partial<
  Record<SubmissionFormInputs['action'], string>
> = {
  adminEdit: 'Changes saved.',
  accept: 'Picture accepted.',
  reject: 'Picture rejected.',
};

type Airline = {
  name: string;
  legalName: string | null;
  iataCodes: string[];
  designators: {
    icao: string;
    callsign: string | null;
    note: string | null;
  }[];
};

/*
 * The screening form. In 'admin' mode it edits a picture in any state past
 * the draft, outside the queue: every decision it takes is forced, and it
 * can overturn a rejection.
 */
const SubmissionPictureCard = ({
  id,
  data,
  mode = 'screening',
}: {
  id: number;
  data: PictureRow;
  mode?: 'screening' | 'admin';
}) => {
  const { user } = useContext(AuthContext);
  const isAdmin = sessionUserIsAdmin(user);
  const isAdminMode = mode === 'admin';
  const [adminDoneMessage, setAdminDoneMessage] = useState<string | null>(null);
  const isScreener = sessionUserIsScreener(user);
  const isSeniorScreener = sessionUserIsSeniorScreener(user);
  const isDatabaseManager = sessionUserIsDatabaseManager(user);
  const previouslySkippedByMe = data.screenings.some(
    (screening) =>
      screening.action === 'skip' &&
      screening.screenerUsername === user?.username,
  );
  const isEscalated = data.isEscalated;
  // Escalations are decided on the picture, so the author stays hidden
  // until asked for
  const [showAuthor, setShowAuthor] = useState(false);
  // Airline form opened from the flight fields, airlineId null adds one
  const [airlineModal, setAirlineModal] = useState<{
    airlineId: number | null;
    initialName?: string;
  } | null>(null);
  const {
    register,
    trigger,
    handleSubmit,
    setError,
    getValues,
    clearErrors,
    setValue,
    control,
    reset,
    formState: { errors, isSubmitSuccessful, isSubmitting },
    watch,
  } = useForm<SubmissionFormInputs>({ mode: 'onChange' });

  const queryClient = useQueryClient();
  const router = useRouter();
  const { invalidatePictures } = usePictureCache();

  const pullMutation = useMutation({
    mutationFn: async (): Promise<ApiResponse<{ previewUuid: string }>> => {
      const res = await fetch('/api/v1/moderation/submission/pull', {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? 'Unexpected error');
      return data;
    },
    onSuccess: (data) => {
      if (data.data) router.push(`/moderation/screen/${data.data.previewUuid}`);
    },
  });

  const pullEscalatedMutation = useMutation({
    mutationFn: async (): Promise<ApiResponse<{ previewUuid: string }>> => {
      const res = await fetch('/api/v1/moderation/submission/pull-escalated', {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? 'Unexpected error');
      return data;
    },
    onSuccess: (data) => {
      if (data.data) router.push(`/moderation/screen/${data.data.previewUuid}`);
    },
  });

  const pullCustomFieldMutation = useMutation({
    mutationFn: async (): Promise<ApiResponse<{ previewUuid: string }>> => {
      const res = await fetch(
        '/api/v1/moderation/submission/pull-custom-fields',
        { method: 'POST' },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? 'Unexpected error');
      return data;
    },
    onSuccess: (data) => {
      if (data.data) router.push(`/moderation/screen/${data.data.previewUuid}`);
    },
  });

  const onSubmit = async (data: SubmissionFormInputs) => {
    const urls = {
      accept: '/api/v1/moderation/submission/accept',
      reject: '/api/v1/moderation/submission/reject',
      edit: '/api/v1/moderation/submission/edit',
      adminEdit: '/api/v1/moderation/submission/admin-edit',
      escalate: '/api/v1/moderation/submission/escalate',
      skip: '/api/v1/moderation/submission/skip',
    };

    const forced =
      (data.action === 'accept' || data.action === 'reject') &&
      (isAdminMode || (isAdmin && data.force));

    const picturePayload = {
      picture: id,
      force: forced || undefined,
      aircraft: data.aircraft?.value,
      aircraftReg: data.aircraftReg,
      airline: data.airline?.value,
      departure: data.departure?.value,
      arrival: data.arrival?.value,
      flightNumber: data.flightNumber,
      callsign: data.callsign,
      blockTime: data.blockTime || '0000',
      subcategory: data.subcategory?.value,
      locationAirport: data.locationAirport?.value,
      customLocation: data.customLocation,
      description: data.description,
      addons: data.addons.map((addon) => Number(addon.value)),
      screenerNotes: data.screenerNotes,
      category: data.category?.value,
    };

    const rejectPayload = {
      picture: id,
      screenerNotes: data.screenerNotes,
      rejectionReasons: data.rejectionReasons,
      customReason: data.rejectionReasons?.includes(CUSTOM_REJECTION_REASON_ID)
        ? data.customReason
        : undefined,
      ignoreOtherReasons: (isEscalated || forced) && data.ignoreOtherReasons,
      force: forced || undefined,
    };

    // Votes save the metadata. Reject and skip don't, so invalid fields
    // never block them.
    const payload =
      data.action === 'reject'
        ? rejectPayload
        : data.action === 'skip'
          ? { picture: id, screenerNotes: data.screenerNotes }
          : picturePayload;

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
      return false;
    }

    if (!res.ok) {
      setError('root', { type: 'server', message: response.message });
      return false;
    }

    invalidatePictures();
    if (isAdminMode) {
      setAdminDoneMessage(ADMIN_DONE_MESSAGES[data.action] ?? null);
      await queryClient.invalidateQueries({ queryKey: [REPORTS_QUERY_KEY] });
      // The new status changes which actions are offered
      router.refresh();
    }
    return true;
  };

  const [fullscreen, setFullscreen] = useState(false);
  const [attributionModal, setAttributionModal] = useState<boolean>(false);
  const [showHistogram, setShowHistogram] = useState<boolean>(false);
  const [showGrid, setShowGrid] = useState(false);
  const [showLevelLines, setShowLevelLines] = useState(false);

  const toolbarItems: PictureToolbarItem[] = [
    ...(data.discordQueueThreadUrl
      ? [
          {
            key: 'discussion',
            icon: faMessage,
            label: 'Discussion',
            onClick: () =>
              openDiscordThread(data.discordQueueThreadUrl as string),
          },
        ]
      : []),
    {
      key: 'copyId',
      icon: faCopy,
      label: 'Copy ID',
      onClick: () => navigator.clipboard.writeText(data.id.toString()),
    },
    {
      key: 'histogram',
      icon: faChartSimple,
      label: 'Histogram',
      onClick: () => setShowHistogram((prev) => !prev),
      active: showHistogram,
    },
    {
      key: 'share',
      icon: faShare,
      label: 'Share',
      onClick: () => setAttributionModal(true),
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

  const categoryValue = watch?.('category');
  const aircraftRegValue = watch?.('aircraftReg');
  const flightNumberValue = watch?.('flightNumber');
  const callsignValue = watch?.('callsign');

  const locationRequired =
    categoryValue &&
    isLocationRequired(categoryValue.value as PictureCategoryValue);

  const aircraftRequired =
    categoryValue &&
    isAircraftRequired(categoryValue.value as PictureCategoryValue);

  const locationType = useWatch({
    control,
    name: 'locationType',
  });

  const action = useWatch({
    control,
    name: 'action',
  });

  const forceValue = useWatch({
    control,
    name: 'force',
  });
  const isForced =
    (action === 'accept' || action === 'reject') &&
    (isAdminMode || (isAdmin && !!forceValue));

  // Reject and skip save no metadata, so other fields' errors don't block them
  const onInvalid = async (invalidErrors: typeof errors) => {
    if (
      (action === 'reject' &&
        !invalidErrors.rejectionReasons &&
        !invalidErrors.customReason) ||
      action === 'skip'
    ) {
      clearErrors();
      await onSubmit(getValues());
    }
  };

  useEffect(() => {
    reset({
      description: data.description,
      aircraft:
        data.aircraftId && data.aircraftName
          ? { value: data.aircraftId.toString(), label: data.aircraftName }
          : null,
      aircraftReg: data.aircraftRegistration ?? '',
      subcategory: data.subcategory
        ? {
            value: data.subcategory,
            label:
              data.category && data.subcategory
                ? getSubcategoryLabel(data.category, data.subcategory)
                : findSubcategoryLabel(data.subcategory),
          }
        : undefined,
      locationAirport: data.locationAirportId
        ? {
            value: data.locationAirportId.toString(),
            label: `${data.locationAirportIcao} - ${data.locationAirportName}`,
          }
        : null,
      customLocation: data.locationString ?? '',
      addons: data.addons
        .filter((a) => a.id)
        .map((a) => ({ value: a.id!.toString(), label: a.name })),
      departure: data.departureAirportId
        ? {
            value: data.departureAirportId.toString(),
            label: `${data.departureAirportIcao} - ${data.departureAirportName}`,
          }
        : null,
      arrival: data.arrivalAirportId
        ? {
            value: data.arrivalAirportId.toString(),
            label: `${data.arrivalAirportIcao} - ${data.arrivalAirportName}`,
          }
        : null,
      blockTime: data.flightTime
        ? data.flightTime.toString().padStart(4, '0')
        : '',
      airline:
        data.airlineId && data.airlineName
          ? {
              value: data.airlineId.toString(),
              label: data.airlineName,
            }
          : null,
      callsign: data.callsign ?? '',
      flightNumber: data.flightNumber ?? '',
      screenerNotes: '',
      customReason: '',
      ignoreOtherReasons: false,
      force: false,
      category: data.category
        ? (pictureCategories.find((c) => c.value === data.category) ?? null)
        : null,
      locationType: data.locationAirportId ? 'airport' : 'custom',
    });
  }, [data, reset]);

  const suggestedAircraft =
    !data.aircraftId && data.aircraftName ? data.aircraftName : null;
  const suggestedAirline =
    !data.airlineId && data.airlineName ? data.airlineName : null;
  const suggestedAddons = data.addons.filter((addon) => !addon.id);
  // Database managers only, see pullCustomFieldSubmission. Reject stays
  // available; a bad picture needs no resolved fields. Accept/escalate/skip
  // need Save first.
  const hasCustomFields =
    !!suggestedAircraft || !!suggestedAirline || suggestedAddons.length > 0;
  // Plain screeners screen blind: this tells that an earlier opinion exists,
  // never which one.
  const screeningStage =
    isAdminMode && data.status !== 'queued'
      ? data.status
      : isEscalated
        ? 'escalated'
        : hasCustomFields
          ? 'custom fields to resolve'
          : data.hasActiveScreening
            ? 'awaiting second opinion'
            : 'first screening';

  const selectedAirlineId = useWatch({
    control,
    name: 'airline',
  });

  const { data: airlineInfo } = useQuery<Airline>({
    queryKey: ['airline', selectedAirlineId?.value],
    queryFn: async () => {
      return fetch(`/api/v1/data/airline/${selectedAirlineId?.value}`)
        .then((r) => r.json() as Promise<ApiResponse<Airline>>)
        .then((res) => res.data as Airline);
    },
    enabled:
      !!selectedAirlineId?.value &&
      Number(selectedAirlineId?.value) != data.airlineId,
  });

  const displayedAirline =
    airlineInfo ??
    (data.airlineId
      ? {
          name: data.airlineName,
          legalName: data.airlineLegalName,
          iataCodes: data.airlineIataCodes,
          designators: data.airlineDesignators,
        }
      : null);
  const airlineIcaos =
    displayedAirline?.designators.map(({ icao }) => icao) ?? [];

  const airlineIatas = displayedAirline?.iataCodes ?? [];

  const flightNumberIataMismatch =
    airlineIatas.length > 0 &&
    !!flightNumberValue &&
    !airlineIatas.some((iata) =>
      flightNumberValue.toUpperCase().startsWith(iata),
    );
  // Any current designator counts, British Airways flies as BAW and SHT
  const callsignIcaoMismatch =
    airlineIcaos.length > 0 &&
    !!callsignValue &&
    !airlineIcaos.some((icao) => callsignValue.toUpperCase().startsWith(icao));

  const {
    loadAirportOptions,
    loadAircraftOptions,
    loadAirlineOptions,
    loadAddonsOptions,
  } = useAsyncSelectLoaders(data?.flightsimId ?? undefined);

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
        alt={getPictureTitle(
          { ...data, username: data.userUsername },
          { seo: true },
        )}
        aspectRatio={data.aspectRatio}
        previewHash={data.previewHash}
        noRounded
        storageVersion={data.storageVersion}
      />
      <BlockElement id={id.toString()}>
        <form onSubmit={handleSubmit(onSubmit, onInvalid)}>
          <PictureDisplay
            image={data.image}
            alt={getPictureTitle(data, { seo: true })}
            aspectRatio={data.aspectRatio}
            isProcessing={false}
            storageVersion={data.storageVersion}
            size="full"
            previewHash={data.previewHash}
            onClick={() => setFullscreen(true)}
            showGrid={showGrid}
            showLevelLines={showLevelLines}
            noRounded
          />
          {previouslySkippedByMe && (
            <div className="px-6 pt-6">
              <WarningBlock variation="info">
                You previously skipped this submission.
              </WarningBlock>
            </div>
          )}
          <div className="px-6 pt-6">
            <WarningBlock variation="info">
              {data.queuePosition != null
                ? `Number ${data.queuePosition} in the screening queue, ${screeningStage}.`
                : isAdminMode && data.status !== 'queued'
                  ? `Picture status: ${screeningStage}.`
                  : `Screening status: ${screeningStage}.`}
            </WarningBlock>
          </div>
          {isEscalated && !showAuthor && (
            <div className="px-6 pt-6 flex items-center gap-4">
              <span>The author is hidden.</span>
              <Button
                icon={faEye}
                text="Show author"
                size="small"
                onClick={() => setShowAuthor(true)}
              />
            </div>
          )}
          {isEscalated && showAuthor && (
            <div className="px-6 pt-6">
              <div className="flex flex-col sm:flex-row">
                <Link
                  href={`/member/${data.userUsername}`}
                  className="flex flex-row group"
                >
                  <div className="mr-4">
                    <div className="relative w-12.5 h-12.5 border border-sp-gray-200 dark:border-sp-gray-600 rounded-full">
                      <Image
                        {...generatePfpWithPreview(
                          data.userPfp,
                          data.userPfpPreviewHash,
                          data.userPfpStorageVersion,
                          'small',
                        )}
                        fill
                        alt={`${data.userUsername}'s profile picture`}
                        quality={100}
                        className="rounded-full"
                      />
                    </div>
                  </div>
                  <div>
                    <span className="font-bold text-xl block whitespace-nowrap">
                      {data.userUsername}
                    </span>
                    <span className="text-sp-gray-500 dark:text-sp-gray-400 text-sm block whitespace-nowrap">
                      {displayDate(new Date(data.createdAt))}
                    </span>
                  </div>
                </Link>
              </div>
            </div>
          )}
          <div className="p-6">
            <div className="flex flex-col flex-1 gap-4">
              <PictureToolbar items={toolbarItems} />
              {showHistogram && <PictureHistogramPanel pictureId={data.id} />}
              <FormGroup
                title="Picture Setup"
                className="flex flex-col gap-4 p-4"
              >
                <div className="flex flex-col lg:flex-row gap-4 w-full">
                  <div className="flex-1 min-w-0">
                    <Input
                      label="Flight simulator"
                      icon={faPlane}
                      type="text"
                      placeholder=""
                      id="flightsim"
                      value={data.flightsimName ?? ''}
                      disabled
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <Controller
                      name="category"
                      control={control}
                      rules={{ required: 'Category is required' }}
                      render={({ field }) => (
                        <SearchableSelect
                          label="Category"
                          required
                          id="category"
                          options={pictureCategories}
                          icon={faTag}
                          name="category"
                          value={field.value}
                          onChange={(option) => {
                            field.onChange(option);
                            setValue('subcategory', null);
                            if (option.value == 'airport') {
                              setValue('locationType', 'airport');
                            }
                            setTimeout(() => {
                              trigger('aircraft');
                              trigger('aircraftReg');
                              trigger('locationAirport');
                              trigger('customLocation');
                            }, 0);
                          }}
                          placeholder="Aircraft"
                          message={errors?.category?.message}
                        />
                      )}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <Controller
                      name="subcategory"
                      control={control}
                      rules={{
                        required: 'Subcategory is required',
                      }}
                      render={({ field }) => (
                        <SearchableSelect
                          label="Subcategory"
                          required
                          id="subcategory"
                          options={
                            categoryValue
                              ? getSubcategoryOptions(categoryValue.value)
                              : []
                          }
                          icon={faLocationDot}
                          name="subcategory"
                          value={field.value}
                          onChange={async (option) => {
                            field.onChange(option);
                            setTimeout(() => {
                              trigger('locationAirport');
                              trigger('customLocation');
                            }, 0);
                          }}
                          placeholder="Cruising above"
                          message={errors?.subcategory?.message}
                        />
                      )}
                    />
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex-1 min-w-0">
                    <Select
                      label="Location type"
                      required={!!locationRequired}
                      {...register('locationType', {
                        onChange: () => {
                          setTimeout(() => {
                            trigger('locationAirport');
                            trigger('customLocation');
                          }, 0);
                        },
                      })}
                    >
                      <option value="airport">Airport</option>
                      {categoryValue && categoryValue.value != 'airport' && (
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
                              getValues('locationType') == 'airport'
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
                              getValues('locationType') == 'custom'
                            ) {
                              return 'Location is required';
                            }
                            return true;
                          },
                        })}
                        required={
                          !!locationRequired && locationType == 'custom'
                        }
                        maxLength={100}
                        message={errors?.customLocation?.message}
                      />
                    </div>
                  </Activity>
                </div>
                {suggestedAircraft && (
                  <WarningBlock variation="info">
                    Uploader suggested a new aircraft: &ldquo;
                    <strong>{suggestedAircraft}</strong>&rdquo;{' '}
                    <LlmPromptMenu
                      kind="addon"
                      name={suggestedAircraft}
                      sim={data.flightsimName ?? ''}
                    />
                    . Pick an existing one or leave blank.
                  </WarningBlock>
                )}
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex-2 min-w-0">
                    <Controller
                      name="aircraft"
                      control={control}
                      rules={{
                        validate: (value) => {
                          if (aircraftRequired && !value?.value) {
                            return 'Aircraft is required';
                          }
                          if (!value?.value && getValues('aircraftReg')) {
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
                          value={field.value}
                          onChange={(option) => {
                            field.onChange(option);
                            clearErrors('aircraft');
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
                          if (aircraftRequired && !value) {
                            return 'Aircraft registration is required';
                          }
                          if (!value && getValues('aircraft')?.value) {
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
                          value={field.value ?? ''}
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
                        />
                      )}
                    />
                  </div>
                  <div className="flex flex-col justify-end relative">
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        disabled={!aircraftRegValue}
                        render={
                          <RoundedButton
                            icon={faMagnifyingGlass}
                            aria-label="Look up aircraft reg"
                          />
                        }
                      />
                      <DropdownMenuContent>
                        <DropdownMenuLinkOption
                          icon={faCamera}
                          text="JetPhotos"
                          href={`https://www.jetphotos.com/photo/keyword/${encodeURIComponent(aircraftRegValue ?? '')}`}
                          external
                        />
                        <DropdownMenuLinkOption
                          icon={faPlaneCircleCheck}
                          text="Planespotters"
                          href={`https://www.planespotters.net/search?q=${encodeURIComponent(aircraftRegValue ?? '')}`}
                          external
                        />
                        <DropdownMenuLinkOption
                          icon={faDatabase}
                          text="Airfleets"
                          href={`https://www.airfleets.net/recherche/?key=${encodeURIComponent(aircraftRegValue ?? '')}&x=0&y=0`}
                          external
                        />
                        <DropdownMenuLinkOption
                          icon={faMagnifyingGlass}
                          text="Google"
                          href={`https://www.google.com/search?q=${encodeURIComponent(aircraftRegValue ?? '')}`}
                          external
                        />
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
                {suggestedAddons.length > 0 && (
                  <WarningBlock variation="info">
                    Uploader suggested{' '}
                    {suggestedAddons.length === 1
                      ? 'a new addon'
                      : 'new addons'}
                    :{' '}
                    {suggestedAddons.map((addon, index) => (
                      <span key={addon.name}>
                        &ldquo;<strong>{addon.name}</strong>&rdquo;{' '}
                        <LlmPromptMenu
                          kind="addon"
                          name={addon.name}
                          sim={data.flightsimName ?? ''}
                        />
                        {index < suggestedAddons.length - 1 ? ', ' : ''}
                      </span>
                    ))}
                    . Pick an existing entry for each or leave blank.
                  </WarningBlock>
                )}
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
                      placeholder="Addons"
                      message={errors?.addons?.message}
                      value={field.value}
                      onChange={(options) => field.onChange(options)}
                    />
                  )}
                />
              </FormGroup>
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
              <FormGroup title="Flight" className="flex flex-col gap-4 p-4">
                {suggestedAirline && (
                  <WarningBlock variation="info">
                    Uploader suggested a new airline: &ldquo;
                    <strong>{suggestedAirline}</strong>&rdquo;{' '}
                    <span className="inline-flex flex-col align-middle">
                      <RoundedButton
                        size="sm"
                        icon={faPlus}
                        aria-label={`Add airline "${suggestedAirline}"`}
                        onClick={() =>
                          setAirlineModal({
                            airlineId: null,
                            initialName: suggestedAirline,
                          })
                        }
                      />
                    </span>
                    .{' '}
                    {isDatabaseManager
                      ? 'Pick an existing one, add it or leave blank.'
                      : 'Pick an existing one or leave blank.'}
                  </WarningBlock>
                )}
                <AirlineFormModal
                  isOpen={!!airlineModal}
                  onClose={() => setAirlineModal(null)}
                  onSaved={(entry) => {
                    setAirlineModal(null);
                    setValue(
                      'airline',
                      { value: String(entry.id), label: entry.name },
                      { shouldDirty: true },
                    );
                    clearErrors('airline');
                    queryClient.invalidateQueries({
                      queryKey: ['airline', String(entry.id)],
                    });
                  }}
                  airlineId={airlineModal?.airlineId}
                  initialName={airlineModal?.initialName}
                />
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
                                  const body =
                                    (await res.json()) as ApiResponse<Airline>;
                                  return body.data as Airline;
                                },
                              });
                            } else {
                              queryClient.removeQueries({
                                queryKey: ['airline'],
                              });
                            }
                          }}
                          placeholder="Finnair"
                          message={errors?.airline?.message}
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
                          message={errors?.arrival?.message}
                          isClearable
                        />
                      )}
                    />
                  </div>
                </div>
                {displayedAirline && selectedAirlineId?.value && (
                  <WarningBlock className="my-2">
                    <h3>Airline information:</h3>
                    {displayedAirline.legalName && (
                      <p>
                        <b>Legal name:</b> {displayedAirline.legalName}
                      </p>
                    )}
                    <p>
                      <b>IATA:</b>{' '}
                      {displayedAirline.iataCodes.join(', ') || 'None'}
                    </p>
                    {displayedAirline.designators.map((designator) => (
                      <p key={designator.icao}>
                        <b>ICAO:</b> {designator.icao}
                        {designator.callsign &&
                          `, callsign ${designator.callsign}`}
                        {designator.note && ` (${designator.note})`}
                      </p>
                    ))}
                    {isDatabaseManager && (
                      <Button
                        icon={faPen}
                        text="Edit airline"
                        size="small"
                        className="w-full sm:w-48 mt-2"
                        onClick={() =>
                          setAirlineModal({
                            airlineId: Number(selectedAirlineId.value),
                          })
                        }
                      />
                    )}
                  </WarningBlock>
                )}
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
                          value={field.value ?? ''}
                          onChange={(e) => {
                            field.onChange(
                              e.target.value.replace(/[^0-9]/g, ''),
                            );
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
                  <div className="flex flex-col justify-end relative">
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        disabled={!flightNumberValue && !callsignValue}
                        render={
                          <RoundedButton
                            icon={faLocationCrosshairs}
                            aria-label="Look up flight"
                          />
                        }
                      />
                      <DropdownMenuContent>
                        <DropdownMenuLinkOption
                          icon={faHashtag}
                          text="Flightradar24"
                          href={`https://www.flightradar24.com/data/flights/${encodeURIComponent((flightNumberValue || callsignValue || '').toLowerCase())}`}
                          external
                        />
                        <DropdownMenuLinkOption
                          icon={faWalkieTalkie}
                          text="FlightAware"
                          href={`https://www.flightaware.com/live/flight/${encodeURIComponent((callsignValue || flightNumberValue || '').toUpperCase())}`}
                          external
                        />
                        <DropdownMenuLinkOption
                          icon={faClockRotateLeft}
                          text="Airfleets Flightlog"
                          href="https://www.airfleets.net/flightlog/search.htm"
                          external
                        />
                        <DropdownMenuLinkOption
                          icon={faMagnifyingGlass}
                          text="Google"
                          href={`https://www.google.com/search?q=${encodeURIComponent([flightNumberValue, callsignValue].filter(Boolean).join(' '))}`}
                          external
                        />
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
                {(flightNumberIataMismatch || callsignIcaoMismatch) && (
                  <WarningBlock variation="warning">
                    {flightNumberIataMismatch && (
                      <p>
                        Flight number doesn&apos;t start with{' '}
                        {displayedAirline?.name}&apos;s IATA{' '}
                        {airlineIatas.length > 1 ? 'codes' : 'code'} (
                        {airlineIatas.join(', ')}). Not necessarily wrong, worth
                        a check.
                      </p>
                    )}
                    {callsignIcaoMismatch && (
                      <p>
                        Callsign doesn&apos;t start with{' '}
                        {displayedAirline?.name}&apos;s ICAO{' '}
                        {airlineIcaos.length > 1 ? 'codes' : 'code'} (
                        {airlineIcaos.join(', ')}). Not necessarily wrong, worth
                        a check.
                      </p>
                    )}
                  </WarningBlock>
                )}
              </FormGroup>
              <ScreeningCrossCheck
                authorId={data.userId}
                aircraftReg={aircraftRegValue ?? ''}
                anonymous={!isAdminMode}
              />
              <FormGroup title="Moderation" className="flex flex-col gap-4 p-4">
                {(isEscalated || isAdminMode) && data.screenings.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <span className="font-bold">Screening history</span>
                    <span className="text-sp-gray-300">
                      {isAdminMode
                        ? 'Every screening of this picture, newest first.'
                        : 'Visible only if it is an escalated picture.'}
                    </span>
                    {data.screenings.map((screening) => (
                      <div
                        key={screening.id}
                        className="border-b border-sp-gray-200 dark:border-sp-gray-600 pb-2"
                      >
                        <p>
                          {screening.action}
                          {screening.screenerUsername &&
                            ` by ${screening.screenerUsername}`}
                          , {displayTimestamp(new Date(screening.createdAt))}
                        </p>
                        {screening.reasons && screening.reasons.length > 0 && (
                          <p>
                            Reasons:{' '}
                            {screening.reasons
                              .map(getRejectionReasonLabel)
                              .join(', ')}
                          </p>
                        )}
                        {screening.customReason && (
                          <p className="whitespace-pre-wrap">
                            Custom reason: {screening.customReason}
                          </p>
                        )}
                        {screening.note && (
                          <p className="whitespace-pre-wrap">
                            {screening.note}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                <Textarea
                  label="Screener notes (internal)"
                  icon={faNoteSticky}
                  placeholder="Notes for other screeners"
                  rows={3}
                  id="notes"
                  {...register('screenerNotes')}
                  maxLength={1000}
                  message={errors.screenerNotes?.message}
                ></Textarea>
                {(isAdminMode || !isSubmitSuccessful || action == 'edit') && (
                  <Select
                    label="Action"
                    id="action"
                    required
                    defaultValue=""
                    message={errors?.action?.message}
                    {...register('action', {
                      required: 'Action is required',
                      onChange: (e) => {
                        reset(getValues(), {
                          keepValues: true,
                          keepDirty: true,
                          keepErrors: true,
                          keepTouched: true,
                        });
                        if (e.target.value == 'reject') {
                          if (!getValues('rejectionReasons')?.length) {
                            setError('rejectionReasons', {
                              message: 'Select at least one rejection reason',
                            });
                          }
                        } else {
                          clearErrors(['rejectionReasons', 'customReason']);
                        }
                      },
                    })}
                  >
                    <option value="" disabled hidden>
                      Select action
                    </option>
                    {isAdminMode ? (
                      <>
                        <option value="adminEdit">Save</option>
                        {data.status !== 'accepted' && (
                          <option value="accept">Save &amp; Accept</option>
                        )}
                        {data.status !== 'rejected' && (
                          <option value="reject">Reject</option>
                        )}
                      </>
                    ) : (
                      <>
                        {hasCustomFields && <option value="edit">Save</option>}
                        <option value="reject">Reject</option>
                        {!hasCustomFields && (
                          <>
                            <option value="accept">Save &amp; Accept</option>
                            <option value="escalate">Escalate</option>
                            <option value="skip">Skip</option>
                          </>
                        )}
                      </>
                    )}
                  </Select>
                )}
                {isAdminMode && isForced && (
                  <p className="text-sp-gray-500 dark:text-sp-gray-400">
                    {data.status === 'rejected'
                      ? 'Accepting overturns the rejection and publishes the picture. An open appeal on it is resolved, and the author is notified.'
                      : 'The decision is final at once, without waiting for the other screeners.'}
                  </p>
                )}
                {!isAdminMode &&
                  isAdmin &&
                  (action === 'accept' || action === 'reject') &&
                  !isSubmitSuccessful && (
                    <div className="flex flex-col gap-1">
                      <Controller
                        name="force"
                        control={control}
                        render={({ field }) => (
                          <StyledCheckbox
                            id="force"
                            checked={field.value}
                            onChange={(e) => field.onChange(e.target.checked)}
                          >
                            Force decision
                          </StyledCheckbox>
                        )}
                      />
                      <p className="text-sp-gray-500 dark:text-sp-gray-400">
                        Admins only. The decision is final at once, without a
                        second opinion or an escalation.
                      </p>
                    </div>
                  )}
                <Controller
                  name="rejectionReasons"
                  control={control}
                  defaultValue={[]}
                  render={({ field }) => (
                    <Activity mode={action !== 'reject' ? 'hidden' : 'visible'}>
                      <div className="grid grid-cols-2 gap-x-4 py-2">
                        <div className="flex flex-col gap-1">
                          {rejectionReasonGroups
                            .filter((g) => g.column === 'left')
                            .map((group) => (
                              <div
                                key={group.id}
                                className="flex flex-col gap-1"
                              >
                                <p className="text-sp-gray-400 mb-1">
                                  {group.label}
                                </p>
                                {group.reasons
                                  .filter((reason) => reason.active)
                                  .map((reason) => (
                                    <Fragment key={`rr-${reason.id}`}>
                                      <StyledCheckbox
                                        id={`rr-${reason.id}`}
                                        checked={
                                          field.value?.includes(reason.id) ??
                                          false
                                        }
                                        onChange={(e) => {
                                          const next = e.target.checked
                                            ? [
                                                ...(field.value ?? []),
                                                reason.id,
                                              ]
                                            : (field.value ?? []).filter(
                                                (id) => id !== reason.id,
                                              );
                                          field.onChange(next);
                                          if (next.length > 0)
                                            clearErrors('rejectionReasons');
                                        }}
                                      >
                                        {reason.label}
                                        <Tooltip content={reason.description}>
                                          <FontAwesomeIcon
                                            icon={faCircleQuestion}
                                            className="ml-1.5 cursor-help"
                                            tabIndex={0}
                                            aria-label={reason.description}
                                            onClick={(e) => {
                                              e.preventDefault();
                                              e.stopPropagation();
                                            }}
                                          />
                                        </Tooltip>
                                      </StyledCheckbox>
                                      {reason.id ===
                                        CUSTOM_REJECTION_REASON_ID &&
                                        field.value?.includes(
                                          CUSTOM_REJECTION_REASON_ID,
                                        ) && (
                                          <Textarea
                                            label="Custom rejection reason"
                                            icon={faPen}
                                            placeholder="The author reads this as written"
                                            rows={2}
                                            id="customReason"
                                            maxLength={
                                              CUSTOM_REJECTION_REASON_MAX_LENGTH
                                            }
                                            {...register('customReason', {
                                              validate: (value) =>
                                                !getValues(
                                                  'rejectionReasons',
                                                )?.includes(
                                                  CUSTOM_REJECTION_REASON_ID,
                                                ) ||
                                                value.trim().length > 0 ||
                                                'Write the custom rejection reason',
                                            })}
                                            message={
                                              errors.customReason?.message
                                            }
                                          />
                                        )}
                                    </Fragment>
                                  ))}
                              </div>
                            ))}
                        </div>
                        <div className="flex flex-col gap-4">
                          {rejectionReasonGroups
                            .filter((g) => g.column === 'right')
                            .map((group) => (
                              <div
                                key={group.id}
                                className="flex flex-col gap-1"
                              >
                                <p className="text-sp-gray-400 mb-1">
                                  {group.label}
                                </p>
                                {group.reasons
                                  .filter((reason) => reason.active)
                                  .map((reason) => (
                                    <Fragment key={`rr-${reason.id}`}>
                                      <StyledCheckbox
                                        id={`rr-${reason.id}`}
                                        checked={
                                          field.value?.includes(reason.id) ??
                                          false
                                        }
                                        onChange={(e) => {
                                          const next = e.target.checked
                                            ? [
                                                ...(field.value ?? []),
                                                reason.id,
                                              ]
                                            : (field.value ?? []).filter(
                                                (id) => id !== reason.id,
                                              );
                                          field.onChange(next);
                                          if (next.length > 0)
                                            clearErrors('rejectionReasons');
                                        }}
                                      >
                                        {reason.label}
                                        <Tooltip content={reason.description}>
                                          <FontAwesomeIcon
                                            icon={faCircleQuestion}
                                            className="ml-1.5 cursor-help"
                                            tabIndex={0}
                                            aria-label={reason.description}
                                            onClick={(e) => {
                                              e.preventDefault();
                                              e.stopPropagation();
                                            }}
                                          />
                                        </Tooltip>
                                      </StyledCheckbox>
                                    </Fragment>
                                  ))}
                              </div>
                            ))}
                        </div>
                      </div>
                      {errors.rejectionReasons && (
                        <FormMessage>
                          {errors.rejectionReasons.message}
                        </FormMessage>
                      )}
                      {((isEscalated && isSeniorScreener) ||
                        (isForced && data.status === 'queued')) && (
                        <div className="flex flex-col gap-1 pt-2">
                          <Controller
                            name="ignoreOtherReasons"
                            control={control}
                            render={({ field }) => (
                              <StyledCheckbox
                                id="ignoreOtherReasons"
                                checked={field.value}
                                onChange={(e) =>
                                  field.onChange(e.target.checked)
                                }
                              >
                                Ignore the other screeners&apos; reasons
                              </StyledCheckbox>
                            )}
                          />
                        </div>
                      )}
                    </Activity>
                  )}
                />
                {(isAdminMode || !isSubmitSuccessful || action == 'edit') && (
                  <Button
                    icon={faCheck}
                    text={isSubmitting ? 'Submitting...' : 'Submit'}
                    className="flex-1"
                    variant="blue"
                    submit
                    disabled={
                      isSubmitting ||
                      (action === 'reject'
                        ? !!errors.rejectionReasons || !!errors.customReason
                        : action === 'skip'
                          ? false
                          : Object.keys(errors).filter(
                              (key) =>
                                key !== 'rejectionReasons' &&
                                key !== 'customReason',
                            ).length > 0)
                    }
                  />
                )}
                {isAdminMode && adminDoneMessage && (
                  <WarningBlock variation="info">
                    {adminDoneMessage}
                  </WarningBlock>
                )}
                {!isAdminMode && isSubmitSuccessful && action !== 'edit' && (
                  <div>
                    <p>Pull next picture to screen.</p>
                    <div className="flex gap-4">
                      {isScreener && (
                        <Button
                          icon={faWandMagicSparkles}
                          text="Pull picture"
                          variant="blue"
                          onClick={() => pullMutation.mutate()}
                          disabled={pullMutation.isPending}
                        />
                      )}
                      {isSeniorScreener && (
                        <Button
                          icon={faTriangleExclamation}
                          text="Pull escalated picture"
                          variant="blue"
                          onClick={() => pullEscalatedMutation.mutate()}
                          disabled={pullEscalatedMutation.isPending}
                        />
                      )}
                      {isDatabaseManager && (
                        <Button
                          icon={faPen}
                          text="Pull custom-field picture"
                          variant="blue"
                          onClick={() => pullCustomFieldMutation.mutate()}
                          disabled={pullCustomFieldMutation.isPending}
                        />
                      )}
                    </div>
                    {pullMutation.isError && (
                      <FormMessage>{pullMutation.error.message}</FormMessage>
                    )}
                    {pullEscalatedMutation.isError && (
                      <FormMessage>
                        {pullEscalatedMutation.error.message}
                      </FormMessage>
                    )}
                    {pullCustomFieldMutation.isError && (
                      <FormMessage>
                        {pullCustomFieldMutation.error.message}
                      </FormMessage>
                    )}
                  </div>
                )}
                {!isAdminMode &&
                  isSubmitSuccessful &&
                  action === 'edit' &&
                  hasCustomFields && (
                    <div>
                      <p>Saved. Pull next custom-field picture?</p>
                      <div className="flex gap-4">
                        <Button
                          icon={faPen}
                          text="Pull custom-field picture"
                          variant="blue"
                          onClick={() => pullCustomFieldMutation.mutate()}
                          disabled={pullCustomFieldMutation.isPending}
                        />
                      </div>
                      {pullCustomFieldMutation.isError && (
                        <FormMessage>
                          {pullCustomFieldMutation.error.message}
                        </FormMessage>
                      )}
                    </div>
                  )}
              </FormGroup>
            </div>
            {errors.root && <FormMessage>{errors.root.message}</FormMessage>}
          </div>
        </form>
      </BlockElement>
    </>
  );
};

export default SubmissionPictureCard;
