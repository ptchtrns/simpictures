'use client';

import { useState, ChangeEvent, useRef, useMemo, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Controller, useForm } from 'react-hook-form';
import Cropper, { Area } from 'react-easy-crop';
import Image from 'next/image';
import { HexColorInput, HexColorPicker } from 'react-colorful';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faQuoteLeft,
  faFont,
  faLocationDot,
  faFloppyDisk,
  faPalette,
  faCheck,
  faXmark,
  faImage,
  faTrashCan,
  faRotateLeft,
  faPen,
} from '@fortawesome/free-solid-svg-icons';
import Textarea from '@/components/common/Textarea';
import Input from '@/components/common/Input';
import ThemedReactAsyncSelect from '@/components/common/ThemedReactAsyncSelect';
import { Button } from '@/components/common/Button';
import type { MemberRow } from '@/db/queries/users';
import Modal from '@/components/common/Modal';
import BlockElement from '@/components/common/BlockElement';
import {
  DEFAULT_BANNER_COLOR,
  generateBannerUrl,
  generatePfpUrl,
} from '@simpictures/shared';
import { RoundedButton } from '@/components/common/RoundedButton';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import useClickOutside from '@/lib/hooks/useClickOutside';
import { useProcessingRefresh } from '@/lib/hooks/useProcessingRefresh';
import FormMessage from '@/components/common/FormMessage';
import { ApiResponse } from '@/types/response';
import { isHexColor } from '@/lib/utils/isHexColor';
import type { UpdateProfilePayload as ValidatedProfileFields } from '@/schemas/settings.schema';

type UpdateProfileFormInputs = {
  images: string;
  quickBio: string;
  bio: string;
  homeAirport: {
    value: string;
    label: string;
  };
};

type ProfileSettingsResponse = {
  pfpPresignData?: {
    uuid: string;
    presignedUrl: string;
    fields: Record<string, string>;
  };
  bannerPresignData?: {
    uuid: string;
    presignedUrl: string;
    fields: Record<string, string>;
  };
};

// POST body for /api/v1/settings/profile. Validated fields are picked from
// the zod schema type so they can't drift from it; mime types stay raw
// strings (server validates them); the rest is client-only.
type UpdateProfilePayload = Pick<
  ValidatedProfileFields,
  | 'pfpCrop'
  | 'bannerCrop'
  | 'quickBio'
  | 'bio'
  | 'removePfp'
  | 'bannerMode'
  | 'bannerColor'
  | 'cancelPfpUpload'
  | 'cancelBannerUpload'
> & {
  pfpMimeType?: string;
  bannerMimeType?: string;
  homeAirportId: number | null;
};

// Normalize text for comparison in textarea
const normalize = (str: string) =>
  (str || '')
    .replace(/\r\n/g, '\n')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .trim();

const ProfileForm = ({ userObject }: { userObject: MemberRow }) => {
  const router = useRouter();
  const [isRefreshing, startRefresh] = useTransition();
  const [isCancelling, setIsCancelling] = useState(false);
  const {
    register,
    handleSubmit,
    control,
    setError,
    reset,
    formState: { isSubmitting, errors, isDirty },
  } = useForm<UpdateProfileFormInputs>({
    defaultValues: {
      quickBio: userObject.quickBio,
      bio: normalize(userObject.bio),
      homeAirport: userObject.homeAirportId
        ? {
            value: userObject.homeAirportId.toString(),
            label: `${userObject.homeAirportIcao} - ${userObject.homeAirportName}`,
          }
        : undefined,
    },
  });

  const [showColorPicker, setShowColorPicker] = useState(false);

  // Banner State. The mode/image/color a user picks are overrides on top of
  // what the server reports, so a router.refresh() during processing feeds
  // straight through without any of it having to be copied across.
  const [bannerModeOverride, setBannerModeOverride] = useState<
    'color' | 'image' | null
  >(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const [colorOverride, setColorOverride] = useState<string | null>(null);
  const [bannerCroppedAreaPixels, setBannerCroppedAreaPixels] =
    useState<Area | null>(null);
  const [cropBannerSrc, setCropBannerSrc] = useState('');
  const [bannerCropWindow, setBannerCropWindow] = useState(false);
  const [bannerCrop, setBannerCrop] = useState({ x: 0, y: 0 });
  const [bannerZoom, setBannerZoom] = useState(1);
  const [currentBannerFile, setCurrentBannerFile] = useState<File | null>(null);
  const bannerFileInputRef = useRef<HTMLInputElement | null>(null);
  const showColorPickerButtonRef = useRef(null);
  const colorPickerRef = useRef(null);

  // Profile Picture State
  const [pfpPreview, setPfpPreview] = useState<string | null>(null);
  const [removePfp, setRemovePfp] = useState(false);
  const [pfpCroppedAreaPixels, setPfpCroppedAreaPixels] = useState<Area | null>(
    null,
  );
  const [cropPfpSrc, setCropPfpSrc] = useState('');
  const [pfpCropWindow, setPfpCropWindow] = useState(false);
  const [pfpCrop, setPfpCrop] = useState({ x: 0, y: 0 });
  const [pfpZoom, setPfpZoom] = useState(1);
  const [currentPfpFile, setCurrentPfpFile] = useState<File | null>(null);
  const pfpFileInputRef = useRef<HTMLInputElement | null>(null);
  const [showPfpActionModal, setShowPfpActionModal] = useState(false);

  useClickOutside(
    () => setShowColorPicker(false),
    [showColorPickerButtonRef, colorPickerRef],
  );

  // Read straight off the row every render. The client keeps no idea of its
  // own about what is in flight, so it cannot disagree with the server about
  // when a run started, ended or was cancelled.
  const pfpProcessing = userObject.pfpStatus === 'processing';
  const bannerProcessing = userObject.bannerStatus === 'processing';

  // Same trick the upload page uses: poll the server component until the
  // lambda has reported the processed image back.
  useProcessingRefresh(pfpProcessing || bannerProcessing);

  // What the form would show with every local edit dropped. An upload being
  // processed does not change this: the image it replaces stays live until the
  // lambda has reported the new one back.
  const pfpDefault = useMemo(
    () => ({
      key: userObject.pfp,
      src: generatePfpUrl(userObject.pfp, userObject.pfpStorageVersion, 'full'),
    }),
    [userObject.pfp, userObject.pfpStorageVersion],
  );

  const bannerDefault = useMemo(() => {
    if (isHexColor(userObject.banner)) {
      return { mode: 'color' as const, image: null, color: userObject.banner };
    }
    return {
      mode: 'image' as const,
      image: generateBannerUrl(
        userObject.banner,
        userObject.bannerStorageVersion,
        'full',
      ),
      color: DEFAULT_BANNER_COLOR,
    };
  }, [userObject.banner, userObject.bannerStorageVersion]);

  const bannerMode = bannerModeOverride ?? bannerDefault.mode;
  const bannerImage = bannerPreview ?? bannerDefault.image;
  const color = colorOverride ?? bannerDefault.color;
  const pfpSrc = removePfp
    ? generatePfpUrl(null, 2, 'full')
    : (pfpPreview ?? pfpDefault.src);

  const imageProcessingLabel =
    pfpProcessing && bannerProcessing
      ? 'The profile picture and the banner image are'
      : pfpProcessing
        ? 'The profile picture is'
        : 'The banner image is';

  const pfpFailure =
    userObject.pfpStatus === 'failed' || userObject.pfpStatus === 'rejected'
      ? userObject.pfpStatus
      : null;
  const bannerFailure =
    userObject.bannerStatus === 'failed' ||
    userObject.bannerStatus === 'rejected'
      ? userObject.bannerStatus
      : null;

  const pfpChanged = removePfp || !!currentPfpFile;
  const bannerChanged =
    bannerMode !== bannerDefault.mode ||
    (bannerMode === 'image'
      ? !!currentBannerFile || bannerImage !== bannerDefault.image
      : color !== bannerDefault.color);
  const isUnchanged = !isDirty && !bannerChanged && !pfpChanged;

  const onSubmit = async (data: UpdateProfileFormInputs) => {
    const payload: UpdateProfilePayload = {
      pfpCrop: pfpCroppedAreaPixels ? pfpCroppedAreaPixels : undefined,
      removePfp: removePfp,
      pfpMimeType: currentPfpFile?.type ?? undefined,
      bannerMode: bannerMode,
      bannerCrop: bannerCroppedAreaPixels ? bannerCroppedAreaPixels : undefined,
      bannerColor: bannerMode === 'color' ? color : undefined,
      bannerMimeType: currentBannerFile?.type ?? undefined,
      quickBio: data.quickBio,
      bio: data.bio,
      homeAirportId: data.homeAirport ? Number(data.homeAirport.value) : null,
    };

    const res = await fetch('/api/v1/settings/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const responseData: ApiResponse<ProfileSettingsResponse> = await res.json();
    if (!res.ok) {
      if (responseData.fieldErrors) {
        Object.entries(responseData.fieldErrors).forEach(([field, message]) => {
          setError(field as keyof UpdateProfileFormInputs, {
            type: 'server',
            message: message as string,
          });
        });
      } else {
        setError('root', {
          type: 'server',
          message: responseData.message ?? 'Unexpected error',
        });
      }
      return;
    }

    if (currentBannerFile && responseData.data?.bannerPresignData) {
      try {
        const { presignedUrl, fields } = responseData.data?.bannerPresignData;
        const formData = new FormData();
        Object.entries(fields as Record<string, string>).forEach(
          ([key, value]) => {
            formData.append(key, value);
          },
        );
        formData.append('file', currentBannerFile);
        await fetch(presignedUrl, { method: 'POST', body: formData });
      } catch (error) {
        setError('images', {
          type: 'server',
          message:
            error instanceof Error ? error.message : 'Error uploading banner',
        });
        return;
      }
    }

    if (currentPfpFile && responseData.data?.pfpPresignData) {
      try {
        const { presignedUrl, fields } = responseData.data?.pfpPresignData;
        const formData = new FormData();
        Object.entries(fields as Record<string, string>).forEach(
          ([key, value]) => {
            formData.append(key, value);
          },
        );
        formData.append('file', currentPfpFile);
        await fetch(presignedUrl, { method: 'POST', body: formData });
      } catch (error) {
        setError('images', {
          type: 'server',
          message:
            error instanceof Error ? error.message : 'Error uploading avatar',
        });
        return;
      }
    }

    reset({
      quickBio: data.quickBio,
      bio: data.bio,
      homeAirport: data.homeAirport,
    });
    setCurrentPfpFile(null);
    setCurrentBannerFile(null);
    setRemovePfp(false);

    // Local previews are dropped so the saved images render from the defaults
    // again. The colour override is kept: it already matches what was saved,
    // and dropping it would flash the old colour until the refresh lands.
    setPfpPreview(null);
    setPfpCroppedAreaPixels(null);

    if (currentBannerFile) {
      setBannerPreview(null);
      setBannerModeOverride(null);
      setBannerCroppedAreaPixels(null);
    }

    // Wrapped in a transition so the button keeps saying "Saving changes..."
    // until the new row lands. Without that the form would sit idle for a beat
    // showing neither the old state nor the processing one.
    startRefresh(() => router.refresh());
  };

  /*
   * Discards an upload the lambda has not reported back yet. Deliberately not
   * routed through onSubmit: this must cancel and nothing else, so it carries
   * the stored profile values rather than whatever is staged in the form.
   */
  const cancelUpload = async (imageType: 'avatar' | 'banner') => {
    setIsCancelling(true);
    try {
      const payload: UpdateProfilePayload = {
        quickBio: userObject.quickBio,
        bio: userObject.bio,
        homeAirportId: userObject.homeAirportId,
        cancelPfpUpload: imageType === 'avatar',
        cancelBannerUpload: imageType === 'banner',
      };

      const res = await fetch('/api/v1/settings/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const responseData: ApiResponse = await res.json();
        setError('images', {
          type: 'server',
          message: responseData.message ?? 'Could not cancel the upload',
        });
        return;
      }

      startRefresh(() => router.refresh());
    } finally {
      setIsCancelling(false);
    }
  };

  const loadAirportOptions = (
    inputValue: string,
    callback: (options: { value: string; label: string }[]) => void,
  ) => {
    fetch(`/api/v1/data/airports?${new URLSearchParams({ q: inputValue })}`)
      .then((r) => r.json())
      .then((data) => {
        const options = data.data.map(
          (airport: { id: string; gpsCode: string; name: string }) => ({
            value: airport.id,
            label: `${airport.gpsCode} - ${airport.name}`,
          }),
        );
        callback(options);
      });
  };

  // Profile Picture Handlers
  const onPfpCropComplete = (_: Area, croppedAreaPixels: Area) => {
    if (croppedAreaPixels && !isNaN(croppedAreaPixels.width)) {
      setPfpCroppedAreaPixels(croppedAreaPixels);
    }
  };

  const handlePfpImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 16777216) {
      setError('images', {
        type: 'manual',
        message: 'Profile picture file is too big, 16MB is max',
      });
      handlePfpCancel();
      return;
    }
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setError('images', {
        type: 'manual',
        message:
          'Wrong profile picture file format, only jpeg and png are allowed',
      });
      handlePfpCancel();
      return;
    }

    setCurrentPfpFile(file);
    setPfpCropWindow(true);

    const reader = new FileReader();
    reader.onloadend = () => setCropPfpSrc(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handlePfpCancel = () => {
    setPfpCropWindow(false);
    setPfpPreview(null);
    setPfpCroppedAreaPixels(null);
    setRemovePfp(false);
    if (pfpFileInputRef.current) pfpFileInputRef.current.value = '';
    setCurrentPfpFile(null);
    setCropPfpSrc('');
  };

  const handleRemovePfp = () => {
    setRemovePfp(true);
    setPfpPreview(null);
  };

  const pfpCropComplete = () => {
    setPfpCropWindow(false);
    if (!pfpCroppedAreaPixels) return;

    const image = new window.Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d')!;

      canvas.width = pfpCroppedAreaPixels.width;
      canvas.height = pfpCroppedAreaPixels.height;

      context.drawImage(
        image,
        pfpCroppedAreaPixels.x,
        pfpCroppedAreaPixels.y,
        pfpCroppedAreaPixels.width,
        pfpCroppedAreaPixels.height,
        0,
        0,
        canvas.width,
        canvas.height,
      );

      setPfpPreview(canvas.toDataURL('image/jpeg'));
    };
    image.src = cropPfpSrc;
    setRemovePfp(false);
  };

  // Banner Handlers
  const onBannerCropComplete = (_: Area, croppedAreaPixels: Area) => {
    if (croppedAreaPixels && !isNaN(croppedAreaPixels.width)) {
      setBannerCroppedAreaPixels(croppedAreaPixels);
    }
  };

  const handleBannerImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) {
      handleBannerCancel();
      return;
    }
    const file = e.target.files[0];
    if (!file) {
      handleBannerCancel();
      return;
    }

    if (file.size > 16777216) {
      setError('images', {
        type: 'manual',
        message: 'Banner image file is too big, 16MB is max',
      });
      handleBannerCancel();
      return;
    }
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setError('images', {
        type: 'manual',
        message:
          'Wrong banner image file format, only jpeg and png are allowed',
      });
      handleBannerCancel();
      return;
    }

    setCurrentBannerFile(file);
    setBannerCropWindow(true);

    const reader = new FileReader();
    reader.onloadend = () => setCropBannerSrc(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleBannerCancel = () => {
    setBannerCropWindow(false);
    setBannerPreview(null);
    setBannerCroppedAreaPixels(null);
    setColorOverride(null);
    setBannerModeOverride(null);
    if (bannerFileInputRef.current) bannerFileInputRef.current.value = '';
    setCurrentBannerFile(null);
    setCropBannerSrc('');
  };

  const bannerCropComplete = () => {
    setBannerCropWindow(false);
    if (!bannerCroppedAreaPixels) return;

    const image = new window.Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d')!;

      canvas.width = bannerCroppedAreaPixels.width;
      canvas.height = bannerCroppedAreaPixels.height;

      context.drawImage(
        image,
        bannerCroppedAreaPixels.x,
        bannerCroppedAreaPixels.y,
        bannerCroppedAreaPixels.width,
        bannerCroppedAreaPixels.height,
        0,
        0,
        canvas.width,
        canvas.height,
      );

      setBannerPreview(canvas.toDataURL('image/jpeg'));
    };
    image.src = cropBannerSrc;
    setBannerModeOverride('image');
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      {/* Banner Crop Modal */}
      <Modal
        isOpen={bannerCropWindow}
        onClose={() => setBannerCropWindow(false)}
        fullHeight
        closeOnBackgroundClick={false}
        label="Crop Banner"
      >
        <span className="text-2xl font-bold mb-6">Crop the image</span>
        <div className="relative w-full grow rounded-2xl overflow-hidden">
          <Cropper
            image={cropBannerSrc}
            crop={bannerCrop}
            zoom={bannerZoom}
            aspect={2.5 / 1}
            onCropChange={setBannerCrop}
            onZoomChange={setBannerZoom}
            onCropComplete={onBannerCropComplete}
          />
        </div>
        <div className="w-full flex gap-2 mt-6">
          <Button
            icon={faCheck}
            text="Crop"
            variant="green"
            onClick={bannerCropComplete}
          />
          <Button
            icon={faXmark}
            text="Cancel"
            variant="red"
            onClick={handleBannerCancel}
          />
        </div>
      </Modal>

      {/* Pfp Crop Modal */}
      <Modal
        isOpen={pfpCropWindow}
        onClose={() => setPfpCropWindow(false)}
        fullHeight
        closeOnBackgroundClick={false}
        label="Crop Profile Picture"
      >
        <span className="text-2xl font-bold mb-6">Crop the image</span>
        <div className="relative w-full grow rounded-2xl overflow-hidden">
          <Cropper
            image={cropPfpSrc}
            crop={pfpCrop}
            zoom={pfpZoom}
            aspect={1}
            onCropChange={setPfpCrop}
            onZoomChange={setPfpZoom}
            onCropComplete={onPfpCropComplete}
          />
        </div>
        <div className="w-full flex gap-2 mt-6">
          <Button
            text="Crop"
            onClick={pfpCropComplete}
            icon={faCheck}
            variant="green"
          />
          <Button
            text="Cancel"
            onClick={handlePfpCancel}
            icon={faXmark}
            variant="red"
          />
        </div>
      </Modal>

      {/* Pfp Action Modal */}
      <Modal
        isOpen={showPfpActionModal}
        onClose={() => setShowPfpActionModal(false)}
        isNarrow
        withCloseButton
        label="Profile Picture Actions"
      >
        <span className="text-2xl font-bold mb-6">Profile picture</span>
        <div className="w-full flex flex-col gap-2">
          <Button
            icon={faImage}
            text="Change picture"
            variant="blue"
            onClick={() => {
              setShowPfpActionModal(false);
              pfpFileInputRef.current?.click();
            }}
          />
          {(removePfp || currentPfpFile) && (
            <Button
              icon={faRotateLeft}
              text="Reset to previous picture"
              variant="neutral"
              onClick={() => {
                setShowPfpActionModal(false);
                handlePfpCancel();
              }}
            />
          )}
          {pfpProcessing && (
            <Button
              icon={faXmark}
              text="Cancel upload in progress"
              variant="neutral"
              disabled={isSubmitting || isRefreshing || isCancelling}
              onClick={() => {
                setShowPfpActionModal(false);
                cancelUpload('avatar');
              }}
            />
          )}
          {!removePfp && !currentPfpFile && pfpDefault.key && (
            <Button
              icon={faTrashCan}
              text="Remove profile picture"
              variant="red"
              onClick={() => {
                setShowPfpActionModal(false);
                handleRemovePfp();
              }}
            />
          )}
        </div>
      </Modal>

      {/* Banner and pfp section */}
      <input
        type="file"
        ref={bannerFileInputRef}
        className="hidden"
        accept="image/png,image/jpeg"
        onChange={handleBannerImageChange}
      />
      <input
        className="hidden"
        type="file"
        id="pfp"
        onChange={handlePfpImageUpload}
        ref={pfpFileInputRef}
        accept="image/png,image/jpeg"
      />
      <div className="flex flex-col gap-4">
        <div>
          <label className="mb-2 block">Images</label>
          <div className="mb-12">
            <div className="w-full relative">
              <BlockElement
                bgVariant="alternative"
                className="relative rounded-xl overflow-hidden w-full aspect-2.5/1 flex items-center justify-center"
              >
                {bannerMode === 'image' && bannerImage ? (
                  <Image
                    src={bannerImage}
                    width={1000}
                    height={1000}
                    alt="User's banner image"
                    style={{ objectFit: 'cover' }}
                    className="h-full w-full rounded-xl"
                    unoptimized
                  />
                ) : (
                  <div
                    className="h-full w-full"
                    style={{ backgroundColor: color }}
                  />
                )}
                {bannerProcessing && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/50">
                    <LoadingAnimationCircle size="sm" />
                  </div>
                )}
              </BlockElement>
              <div className="absolute top-4 right-4 flex flex-row gap-2">
                <div className="relative">
                  <RoundedButton
                    size="md"
                    icon={faPalette}
                    aria-label="Set banner color"
                    ref={showColorPickerButtonRef}
                    onClick={() => setShowColorPicker((prev) => !prev)}
                  />
                  {showColorPicker && (
                    <BlockElement
                      id="pickColor"
                      bgVariant="glass"
                      className="absolute top-11 right-0 w-64 z-10 p-4 flex flex-col gap-4 drop-shadow-xl"
                      ref={colorPickerRef}
                    >
                      <HexColorPicker
                        color={color}
                        onChange={(value) => {
                          setBannerModeOverride('color');
                          setColorOverride(value);
                        }}
                        className="mb-2"
                        style={{ width: 'auto' }}
                      />
                      <div className="block relative">
                        <HexColorInput
                          color={color}
                          onChange={setColorOverride}
                          className={
                            'pl-10 pr-3 py-1.75 w-full rounded-xl outline-hidden border bg-sp-gray-100 dark:bg-sp-gray-800 border-sp-gray-200 dark:border-sp-gray-600 focus:border-sp-gray-300 dark:focus:border-sp-gray-400'
                          }
                        />
                        <FontAwesomeIcon
                          aria-hidden="true"
                          icon={faPalette}
                          className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none text-xs text-sp-gray-400"
                        />
                      </div>
                    </BlockElement>
                  )}
                </div>
                <RoundedButton
                  size="md"
                  icon={bannerMode === 'image' && bannerImage ? faPen : faImage}
                  aria-label="Edit banner image"
                  onClick={() => bannerFileInputRef.current?.click()}
                />
                {bannerChanged && (
                  <RoundedButton
                    size="md"
                    icon={faRotateLeft}
                    aria-label="Reset banner"
                    onClick={handleBannerCancel}
                  />
                )}
                {bannerProcessing && (
                  <RoundedButton
                    size="md"
                    icon={faXmark}
                    aria-label="Cancel banner upload"
                    disabled={isSubmitting || isRefreshing || isCancelling}
                    onClick={() => cancelUpload('banner')}
                  />
                )}
              </div>
              <div className="absolute -bottom-12 left-1/2 -translate-x-1/2">
                <div className="relative w-full h-full">
                  {pfpSrc && (
                    <div className="relative size-32 sm:size-40 lg:size-48 rounded-full border-4 border-white dark:border-sp-gray-700">
                      <Image
                        src={pfpSrc}
                        width={500}
                        height={500}
                        alt="User's profile image"
                        style={{ objectFit: 'cover' }}
                        className="group-hover:cursor-pointer group-hover:opacity-70 w-full h-full rounded-full"
                        unoptimized
                      />
                      {pfpProcessing && (
                        <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50">
                          <LoadingAnimationCircle size="sm" />
                        </div>
                      )}
                    </div>
                  )}
                  <div className="absolute top-1 right-1 flex gap-1">
                    <RoundedButton
                      size="md"
                      icon={faPen}
                      aria-label="Edit profile picture"
                      onClick={() => setShowPfpActionModal(true)}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
          {errors.images && (
            <FormMessage type="error">{errors.images.message}</FormMessage>
          )}
          {(pfpProcessing || bannerProcessing) && (
            <p
              aria-live="polite"
              className="text-sp-gray-500 dark:text-sp-gray-400"
            >
              {imageProcessingLabel} being processed. The current one stays in
              use until that is done, and the upload can be cancelled until
              then.
            </p>
          )}
          {pfpFailure && (
            <FormMessage type="error">
              {pfpFailure === 'rejected'
                ? 'The new profile picture did not pass automatic image screening. The previous one is still in use.'
                : 'The new profile picture could not be processed. The previous one is still in use, so upload it again.'}
            </FormMessage>
          )}
          {bannerFailure && (
            <FormMessage type="error">
              {bannerFailure === 'rejected'
                ? 'The new banner image did not pass automatic image screening. The previous one is still in use.'
                : 'The new banner image could not be processed. The previous one is still in use, so upload it again.'}
            </FormMessage>
          )}
        </div>

        <Input
          label="Quick bio"
          icon={faQuoteLeft}
          type="text"
          placeholder="Quick bio"
          id="quickBio"
          {...register('quickBio', { maxLength: 50 })}
          message={errors.quickBio?.message}
          defaultValue={userObject.quickBio}
          maxLength={50}
          autoComplete="off"
          withCount
        />

        <Textarea
          label="Bio"
          icon={faFont}
          rows={8}
          placeholder="Full bio"
          id="bio"
          {...register('bio', {
            maxLength: 500,
            setValueAs: (value) => normalize(value),
          })}
          message={errors.bio?.message}
          defaultValue={userObject.bio}
          maxLength={500}
          autoComplete="off"
          withCount
        />

        <Controller
          name="homeAirport"
          control={control}
          render={({ field }) => (
            <ThemedReactAsyncSelect
              label="Home airport"
              id="homeAirport"
              cacheOptions
              loadOptions={loadAirportOptions}
              defaultOptions
              icon={faLocationDot}
              placeholder="EFHK - Helsinki Vantaa Airport"
              value={field.value}
              onChange={(option) => field.onChange(option)}
              message={errors.homeAirport?.message}
              isClearable
            />
          )}
        />

        <Button
          submit
          icon={faFloppyDisk}
          text={
            isSubmitting || isRefreshing || isCancelling
              ? 'Saving changes...'
              : 'Save changes'
          }
          variant="blue"
          disabled={isSubmitting || isRefreshing || isCancelling || isUnchanged}
        />

        {errors.root && (
          <FormMessage type="error">{errors.root.message}</FormMessage>
        )}
      </div>
    </form>
  );
};

export default ProfileForm;
