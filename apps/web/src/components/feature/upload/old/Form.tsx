'use client';

import { useState, useEffect, useRef, Activity } from 'react';
import { useQuery } from '@tanstack/react-query';
import MetadataPart from './Metadata';
import {
  faAngleLeft,
  faAngleRight,
  faCheck,
  faCrop,
  faMinus,
  faPlus,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { Button } from '@/components/common/Button';

import Select from '@/components/common/Select';
import Slider from '@/components/common/Slider';
import { ThemedLink } from '@/components/common/ThemedLink';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import BlockElement from '@/components/common/BlockElement';
import { Area } from 'react-easy-crop';
import { useForm } from 'react-hook-form';
import { getRatioInfo, RatioString } from '@simpictures/shared';
import { UploadContext, UploadPictureFormInputs } from './UploadContext';
import UploadPart from './Upload';
import WelcomeModal from './WelcomeModal';

const RATIOS: RatioString[] = ['3/2', '16/10', '16/9'];

export default function UploadForm() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [welcomeIsOpen, setWelcomeIsOpen] = useState<boolean>(false);
  const [zoom, setZoom] = useState<number>(1);
  const [crop, setCrop] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const { data: uploadLimit } = useQuery({
    queryKey: ['upload-limit'],
    queryFn: async () => {
      const data = await fetch('/api/v1/pictures/upload-limit')
        .then((r) => r.json())
        .then((res) => res.data);
      return data as {
        current: number;
        limit: number;
        hasAcceptedPicture: boolean;
      };
    },
  });

  const current = uploadLimit?.current ?? 0;
  const limit = uploadLimit?.limit ?? 0;

  useEffect(() => {
    if (uploadLimit?.hasAcceptedPicture !== undefined) {
      setWelcomeIsOpen(!uploadLimit.hasAcceptedPicture);
    }
  }, [uploadLimit?.hasAcceptedPicture]);

  const [acceptedFile, setAcceptedFile] = useState<File | null>(null);

  const [uploadStateDescription, setUploadStateDescription] = useState('');

  const {
    register,
    trigger,
    handleSubmit,
    control,
    setError,
    watch,
    setValue,
    getValues,
    formState: { isSubmitting, errors, isValid },
  } = useForm<UploadPictureFormInputs>({
    mode: 'onChange',
    defaultValues: {
      flightsim: null,
      category: null,
      aircraft: null,
      callsign: '',
      subcategory: null,
      license: '',
      blockTime: '',
      flightNumber: '',
      description: '',
      aircraftReg: '',
      locationType: 'airport',
      customLocation: '',
      addons: [],
    },
  });

  const onSubmit = async (data: UploadPictureFormInputs) => {
    const payload = {
      imageMimeType: acceptedFile?.type,
      flightsim: data.flightsim?.value,
      category: data.category?.value,
      aircraft: data.aircraft?.value,
      aircraftReg: data.aircraftReg,
      departure: data.departure?.value,
      arrival: data.arrival?.value,
      airline: data.airline?.value,
      flightNumber: data.flightNumber,
      callsign: data.callsign,
      blockTime: data.blockTime || '0000',
      subcategory: data.subcategory?.value,
      locationAirport: data.locationAirport?.value,
      customLocation: data.customLocation,
      addons: data.addons.map((addon) => addon.value),
      description: data.description,
      license: data.license,
      crop: croppedAreaPixels,
    };

    // Scroll to top so the user can see upload progress feedback
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
    setUploadStateDescription('Initializing upload');

    // Validate that a file was actually dropped/selected before proceeding
    if (!acceptedFile) {
      setError('root', {
        type: 'manual',
        message: 'Error initializing picture upload.',
      });
      setUploadStateDescription('');
      return;
    }

    setUploadStateDescription('Uploading metadata and processing image.');

    // Step 1: Submit metadata; server validates, creates the record, and returns a presigned S3 URL
    const r = await fetch('/api/v1/pictures', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const response = await r.json();

    if (!r.ok) {
      if (response.fieldErrors) {
        Object.entries(response.fieldErrors).forEach(([field, message]) => {
          setError(field as keyof UploadPictureFormInputs, {
            type: 'server',
            message: message as string,
          });
        });
      } else {
        setError('root', { type: 'server', message: response.message });
      }
      return;
    }

    // Step 2: Upload the image directly to S3 using the presigned URL returned by the server
    try {
      const { presignedUrl, fields } = response.data;
      const formData = new FormData();
      Object.entries(fields as Record<string, string>).forEach(
        ([key, value]) => {
          formData.append(key, value);
        },
      );
      formData.append('file', acceptedFile);
      await fetch(presignedUrl, { method: 'POST', body: formData });
    } catch (error) {
      setError('root', {
        type: 'server',
        message:
          error instanceof Error ? error.message : 'Error uploading picture',
      });
      return;
    }

    setUploadStateDescription('Ready!');

    // Native navigation instead of Next.js-native one, because otherwise it tries to open a modal
    // eslint-disable-next-line react-hooks/immutability
    window.location.href = '/picture/preview/' + response.data?.previewUuid;
  };

  const [step, setStep] = useState<'select' | 'crop' | 'metadata'>('select');
  const [previewURL, setPreviewURL] = useState('');

  const [ratio, setRatio] = useState<number>(16 / 9);

  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area>({
    width: 0,
    height: 0,
    x: 0,
    y: 0,
  });

  useEffect(() => {
    if (step === 'metadata') {
      trigger('flightsim');
      trigger('category');
      trigger('aircraft');
      trigger('aircraftReg');
      trigger('subcategory');
      trigger('license');
    }
  }, [step, trigger]);

  return (
    <UploadContext.Provider
      value={{
        step,
        setStep,
        ratio,
        setRatio,
        zoom,
        setZoom,
        crop,
        setCrop,
        previewURL,
        setPreviewURL,
        croppedAreaPixels,
        setCroppedAreaPixels,
        acceptedFile,
        setAcceptedFile,
        control,
        watch,
        register,
        setValue,
        getValues,
        trigger,
        errors,
        inputRef,
      }}
    >
      <BlockElement className="grow flex flex-col relative">
        <div
          className={`${isSubmitting ? 'block' : 'hidden'} rounded-xl absolute left-0 top-0 right-0 bottom-0 bg-sp-gray-200/75 dark:bg-sp-gray-600/75 z-10 flex flex-col gap-4 items-center justify-center`}
        >
          <LoadingAnimationCircle />
          <span>{uploadStateDescription}</span>
        </div>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="grow">
            <Activity
              mode={step === 'select' || step === 'crop' ? 'visible' : 'hidden'}
            >
              <UploadPart />
            </Activity>
            <Activity mode={step === 'metadata' ? 'visible' : 'hidden'}>
              <MetadataPart />
            </Activity>
          </div>
          <div className="flex justify-end items-center p-4 gap-4">
            {step === 'select' && (
              <div className="w-full flex flex-col">
                <progress
                  value={limit !== 0 ? current / limit : 0}
                  className="
                    max-w-64 h-3 rounded-full bg-sp-gray-300
                    [&::-webkit-progress-bar]:rounded-full
                    [&::-webkit-progress-value]:rounded-full
                    [&::-webkit-progress-bar]:bg-transparent
                    [&::-webkit-progress-value]:bg-sp-blue-400
                    [&::-moz-progress-bar]:rounded-full
                    [&::-moz-progress-bar]:bg-sp-blue-400
                  "
                ></progress>
                <span>
                  {current}&#47;{limit} pictures in the queue
                </span>
              </div>
            )}
            {step === 'crop' && (
              <div className="flex grow items-center gap-4">
                <div className="hidden lg:block">
                  {RATIOS.map((key) => (
                    <Button
                      key={`button_${key}`}
                      icon={faCrop}
                      text={key}
                      variant={
                        getRatioInfo(ratio).ratio == key ? 'green' : 'neutral'
                      }
                      className={`inline-block mr-2 ${getRatioInfo(ratio).ratio == key && 'font-bold'}`}
                      onClick={() => setRatio(getRatioInfo(key).ratioValue)}
                    />
                  ))}
                </div>
                <Select
                  value={getRatioInfo(ratio).ratio}
                  className="block lg:hidden w-24"
                  onChange={(e) =>
                    setRatio(
                      getRatioInfo(e.target.value as RatioString).ratioValue,
                    )
                  }
                >
                  {RATIOS.map((key) => (
                    <option key={`option_${key}`} value={key}>
                      {key}
                    </option>
                  ))}
                </Select>
              </div>
            )}
            {step === 'crop' && (
              <Button
                icon={faXmark}
                text="Cancel"
                className="inline-block"
                onClick={() => {
                  setStep('select');
                  if (inputRef.current) inputRef.current.value = '';
                }}
              />
            )}
            {step === 'crop' && (
              <Button
                icon={faAngleRight}
                text="Next"
                variant="blue"
                className="text-white inline-block"
                onClick={() => setStep('metadata')}
              />
            )}
            {step === 'metadata' && (
              <>
                {!isSubmitting && (
                  <Button
                    icon={faAngleLeft}
                    text="Back"
                    className="inline-block"
                    onClick={() => setStep('crop')}
                  />
                )}
                <Button
                  icon={faCheck}
                  text={isSubmitting ? 'Submitting...' : 'Submit'}
                  variant="blue"
                  className="text-white inline-block"
                  submit
                  disabled={isSubmitting || !isValid}
                />
              </>
            )}
          </div>
          {step === 'crop' && (
            <div className="flex gap-4 p-4">
              <FontAwesomeIcon
                aria-hidden="true"
                icon={faMinus}
                className="text-sp-gray-500 dark:text-sp-gray-400"
              />
              <Slider
                min={100}
                max={300}
                value={zoom * 100}
                onChange={(value: number) => {
                  setZoom(value / 100);
                }}
              />
              <FontAwesomeIcon
                aria-hidden="true"
                icon={faPlus}
                className="text-sp-gray-500 dark:text-sp-gray-400"
              />
              <ThemedLink
                href="/blog/perfect-screenshots#cropping"
                isExternal
                className="-mt-1.5 font-bold ml-2"
              >
                How do I crop?
              </ThemedLink>
            </div>
          )}
        </form>
      </BlockElement>
      <WelcomeModal isOpen={welcomeIsOpen} setIsOpen={setWelcomeIsOpen} />
    </UploadContext.Provider>
  );
}
