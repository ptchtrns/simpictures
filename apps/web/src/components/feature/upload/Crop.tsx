'use client';

import { useRef, useState } from 'react';
import Cropper, { Area } from 'react-easy-crop';
import {
  faCheck,
  faCrop,
  faMinus,
  faPlus,
  faClose,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Button } from '@/components/common/Button';
import Select from '@/components/common/Select';
import Slider from '@/components/common/Slider';
import { ThemedLink } from '@/components/common/ThemedLink';
import { useImagePreparation } from './ImagePreparationProvider';
import BlockElement from '@/components/common/BlockElement';
import { getRatioInfo, RatioString } from '@simpictures/shared';

const RATIOS: RatioString[] = ['3/2', '16/10', '16/9'];

const Crop = () => {
  const {
    previewURL,
    setCroppedAreaPixels,
    crop,
    setCrop,
    zoom,
    setZoom,
    ratio,
    setRatio,
    setAcceptedFile,
    inputRef,
  } = useImagePreparation();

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
          href="/blog/perfect-screenshots#cropping"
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
          <Button
            icon={faClose}
            text="Cancel"
            onClick={() => {
              setAcceptedFile(null);
              if (inputRef?.current) inputRef.current.value = '';
            }}
          />
          <Button
            icon={faCheck}
            text="Submit"
            variant="blue"
            className="text-white"
          />
        </div>
      </div>
    </BlockElement>
  );
};

export default Crop;
