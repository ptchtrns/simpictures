'use client';

import { useRef, useState } from 'react';
import Cropper, { Area } from 'react-easy-crop';
import {
  faCrop,
  faMinus,
  faPlus,
  faClose,
  faUpload,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/common/Button';
import Select from '@/components/common/Select';
import Slider from '@/components/common/Slider';
import { ThemedLink } from '@/components/common/ThemedLink';
import { useImagePreparation } from './ImagePreparationProvider';
import BlockElement from '@/components/common/BlockElement';
import FormMessage from '@/components/common/FormMessage';
import { ApiResponse } from '@/types/response';
import { usePictureCache } from '@/components/feature/picture/usePictureCache';
import { getRatioInfo, RatioString } from '@simpictures/shared';

const RATIOS: RatioString[] = ['3/2', '16/10', '16/9'];

type UploadResponseData = {
  previewUuid: string;
  presignedUrl: string;
  fields: Record<string, string>;
};

const Crop = () => {
  const {
    previewURL,
    croppedAreaPixels,
    setCroppedAreaPixels,
    crop,
    setCrop,
    zoom,
    setZoom,
    ratio,
    setRatio,
    acceptedFile,
    setAcceptedFile,
    inputRef,
  } = useImagePreparation();

  const router = useRouter();
  const { invalidatePictures } = usePictureCache();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [lineWidth, setLineWidth] = useState(0);
  const [lineHeight, setLineHeight] = useState(0);

  const cropGridRef = useRef<HTMLDivElement | null>(null);

  const setHorizontalLine = () => {
    if (!cropGridRef.current) {
      cropGridRef.current = document.querySelector(
        'div.reactEasyCrop_CropArea.reactEasyCrop_CropAreaGrid',
      );
      if (!cropGridRef.current) return;
    }
    setLineWidth(cropGridRef.current.clientWidth / 3);
    setLineHeight(cropGridRef.current.clientHeight / 3);
  };

  const onCropComplete = (croppedArea: Area, croppedAreaPixels: Area) => {
    if (croppedAreaPixels && !isNaN(croppedAreaPixels.width)) {
      setCroppedAreaPixels(croppedAreaPixels);
    }
  };

  const handleUpload = async () => {
    if (!acceptedFile) return;

    setUploadError(null);
    setIsUploading(true);

    try {
      const res = await fetch('/api/v1/pictures', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageMimeType: acceptedFile.type,
          crop: croppedAreaPixels,
        }),
      });
      const body: ApiResponse<UploadResponseData> = await res.json();

      if (!res.ok || !body.data) {
        setUploadError(body.message ?? 'Error uploading picture');
        return;
      }

      const { presignedUrl, fields } = body.data;
      const formData = new FormData();
      Object.entries(fields).forEach(([key, value]) => {
        formData.append(key, value);
      });
      formData.append('file', acceptedFile);

      const uploadRes = await fetch(presignedUrl, {
        method: 'POST',
        body: formData,
      });

      if (!uploadRes.ok) {
        setUploadError('Error uploading picture');
        return;
      }

      router.refresh();
      invalidatePictures();
      setAcceptedFile(null);
      if (inputRef?.current) inputRef.current.value = '';
    } catch {
      setUploadError('Error uploading picture');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <BlockElement className="w-full">
      <div className="w-full h-[65vh] relative rounded-xl overflow-hidden">
        <Cropper
          image={previewURL}
          crop={crop}
          zoom={zoom}
          aspect={ratio}
          onCropChange={(crop) => {
            // Fix for behvaiour after library update
            // Of x and y values becoming NaN after switching to the crop 2nd time
            if (isNaN(crop.x) || isNaN(crop.y)) {
              setCrop({ x: 0, y: 0 });
              return;
            }
            setCrop(crop);
          }}
          onCropComplete={onCropComplete}
          onCropAreaChange={() => setHorizontalLine()}
          onZoomChange={setZoom}
          zoomSpeed={0.07}
        />
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translateX(-50%)',
            height: '1px',
            backgroundColor: 'rgba(255, 255, 255, 0.5)',
            zIndex: 10,
            pointerEvents: 'none',
            width: `${lineWidth}px`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translateY(-50%)',
            width: '1px',
            backgroundColor: 'rgba(255, 255, 255, 0.5)',
            zIndex: 10,
            pointerEvents: 'none',
            height: `${lineHeight}px`,
          }}
        />
      </div>
      <div className="flex items-center gap-4 p-4">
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
          href="/docs/guidelines#42-framing-rejections"
          isExternal
          className="font-bold ml-2 whitespace-nowrap"
        >
          How do I crop?
        </ThemedLink>
      </div>
      <div className="flex items-center justify-between gap-4 p-4">
        <div className="flex items-center">
          <div className="hidden lg:block">
            {RATIOS.map((key) => (
              <Button
                key={`button_${key}`}
                icon={faCrop}
                text={key}
                variant={getRatioInfo(ratio).ratio == key ? 'green' : 'neutral'}
                className={`inline-block mr-2 ${getRatioInfo(ratio).ratio == key && 'font-bold'}`}
                onClick={() => setRatio(getRatioInfo(key).ratioValue)}
              />
            ))}
          </div>
          <Select
            value={getRatioInfo(ratio).ratio}
            className="block lg:hidden w-24"
            onChange={(e) =>
              setRatio(getRatioInfo(e.target.value as RatioString).ratioValue)
            }
          >
            {RATIOS.map((key) => (
              <option key={`option_${key}`} value={key}>
                {key}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex items-center gap-4">
          {uploadError && <FormMessage type="error">{uploadError}</FormMessage>}
          <Button
            icon={faClose}
            text="Cancel"
            disabled={isUploading}
            onClick={() => {
              setAcceptedFile(null);
              if (inputRef?.current) inputRef.current.value = '';
            }}
          />
          <Button
            icon={faUpload}
            text={isUploading ? 'Uploading...' : 'Upload'}
            variant="blue"
            className="text-white"
            disabled={isUploading}
            onClick={handleUpload}
          />
        </div>
      </div>
    </BlockElement>
  );
};

export default Crop;
