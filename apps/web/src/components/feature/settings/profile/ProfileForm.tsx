'use client';

import { useState, ChangeEvent, useRef, useMemo } from 'react';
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
import { generateBannerUrl, generatePfpUrl } from '@simpictures/shared';
import { RoundedButton } from '@/components/common/RoundedButton';
import useClickOutside from '@/lib/hooks/useClickOutside';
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
> & {
  pfpMimeType?: string;
  bannerMimeType?: string;
  pfpUuid?: string;
  bannerUuid?: string;
  homeAirportId: number | null;
};

// Normalize text for comparison in textarea
const normalize = (str: string) =>
  (str || '')
    .replace(/\r\n/g, '\n')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .trim();

const ProfileForm = ({ userObject }: { userObject: MemberRow }) => {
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

  // Banner State
  const [bannerMode, setBannerMode] = useState<'color' | 'image'>(
    !isHexColor(userObject.banner) ? 'image' : 'color',
  );
  const [bannerImage, setBannerImage] = useState<string | null>(
    !isHexColor(userObject.banner)
      ? generateBannerUrl(
          userObject.banner,
          userObject.bannerStorageVersion,
          'full',
        )
      : null,
  );
  const [color, setColor] = useState(
    isHexColor(userObject.banner) ? userObject.banner : '#1da4de',
  );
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
  const [pfpSrc, setPfpSrc] = useState(
    generatePfpUrl(userObject.pfp, userObject.pfpStorageVersion, 'full'),
  );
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

  // Change tracking
  const [imageDefaults, setImageDefaults] = useState({
    pfp: userObject.pfp || null,
    pfpStorageVersion: userObject.pfpStorageVersion,
    banner: userObject.banner,
    bannerStorageVersion: userObject.bannerStorageVersion,
  });

  const pfpChanged = removePfp || !!currentPfpFile;
  const bannerChanged = useMemo(() => {
    const isDefaultColor = isHexColor(imageDefaults.banner);
    const defaultState = {
      mode: isDefaultColor ? 'color' : 'image',
      image: isDefaultColor
        ? null
        : generateBannerUrl(
            imageDefaults.banner,
            imageDefaults.bannerStorageVersion,
            'full',
          ),
      color: isDefaultColor ? imageDefaults.banner : '#1da4de',
    };

    if (bannerMode !== defaultState.mode) return true;

    if (bannerMode === 'image') {
      return !!currentBannerFile || bannerImage !== defaultState.image;
    }

    return color !== defaultState.color;
  }, [bannerMode, bannerImage, color, currentBannerFile, imageDefaults]);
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

    if (!res.ok) {
      setError('root', { type: 'server', message: responseData.message });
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

    if (payload.removePfp) {
      setPfpSrc(generatePfpUrl(null, 2, 'full'));
      setRemovePfp(false);
    } else if (payload.pfpUuid) {
      setPfpSrc(generatePfpUrl(payload.pfpUuid, 2, 'full'));
    }

    if (payload.bannerUuid) {
      setBannerImage(generateBannerUrl(payload.bannerUuid, 2, 'full'));
    }
    setImageDefaults((prev) => ({
      ...prev,
      ...(payload.pfpUuid
        ? { pfp: payload.pfpUuid, pfpStorageVersion: 2 as const }
        : payload.removePfp && { pfp: null }),
      ...(payload.bannerUuid
        ? { banner: payload.bannerUuid, bannerStorageVersion: 2 as const }
        : payload.bannerColor && { banner: payload.bannerColor }),
    }));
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
    setPfpSrc(
      generatePfpUrl(
        imageDefaults.pfp,
        imageDefaults.pfpStorageVersion,
        'full',
      ),
    );
    setPfpCroppedAreaPixels(null);
    setRemovePfp(false);
    if (pfpFileInputRef.current) pfpFileInputRef.current.value = '';
    setCurrentPfpFile(null);
    setCropPfpSrc('');
  };

  const handleRemovePfp = () => {
    setRemovePfp(true);
    setPfpSrc(generatePfpUrl(null, 2, 'full'));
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

      setPfpSrc(canvas.toDataURL('image/jpeg'));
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
    setBannerImage(
      !isHexColor(imageDefaults.banner)
        ? generateBannerUrl(
            imageDefaults.banner,
            imageDefaults.bannerStorageVersion,
            'full',
          )
        : null,
    );
    setBannerCroppedAreaPixels(null);
    setColor(
      isHexColor(imageDefaults.banner) ? imageDefaults.banner : '#1da4de',
    );
    if (bannerFileInputRef.current) bannerFileInputRef.current.value = '';
    setCurrentBannerFile(null);
    setCropBannerSrc('');
    setBannerMode(!isHexColor(imageDefaults.banner) ? 'image' : 'color');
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

      setBannerImage(canvas.toDataURL('image/jpeg'));
    };
    image.src = cropBannerSrc;
    setBannerMode('image');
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
          {!removePfp && !currentPfpFile && imageDefaults.pfp && (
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
                          setBannerMode('color');
                          setColor(value);
                        }}
                        className="mb-2"
                        style={{ width: 'auto' }}
                      />
                      <div className="block relative">
                        <HexColorInput
                          color={color}
                          onChange={setColor}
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
                  icon={
                    !isHexColor(imageDefaults.banner) && bannerMode !== 'color'
                      ? faPen
                      : faImage
                  }
                  aria-label="Edit banner image"
                  onClick={() => bannerFileInputRef.current?.click()}
                />
                {(!!currentBannerFile ||
                  (bannerMode == 'image' &&
                    generateBannerUrl(
                      imageDefaults.banner,
                      imageDefaults.bannerStorageVersion,
                      'full',
                    ) != bannerImage) ||
                  (bannerMode == 'color' && imageDefaults.banner != color)) && (
                  <RoundedButton
                    size="md"
                    icon={faRotateLeft}
                    aria-label="Reset banner"
                    onClick={handleBannerCancel}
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
          text={isSubmitting ? 'Saving changes...' : 'Save changes'}
          variant="blue"
          disabled={isSubmitting || isUnchanged}
        />

        {errors.root && (
          <FormMessage type="error">{errors.root.message}</FormMessage>
        )}
      </div>
    </form>
  );
};

export default ProfileForm;
