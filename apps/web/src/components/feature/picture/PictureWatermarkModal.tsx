'use client';

import type { PictureRow } from '@/db/queries/pictures';
import { Button } from '@/components/common/Button';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import Modal from '@/components/common/Modal';
import Slider from '@/components/common/Slider';
import WarningBlock from '@/components/common/WarningBlock';
import {
  generatePictureUrl,
  WatermarkConfig,
  WatermarkVariant,
} from '@simpictures/shared';
import {
  faCheck,
  faXmark,
  faMoon,
  faSun,
} from '@fortawesome/free-solid-svg-icons';
import {
  CSSProperties,
  Dispatch,
  SetStateAction,
  SyntheticEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Rnd } from 'react-rnd';
import Watermark from './Watermark';

const WATERMARK_ASPECT = 1279 / 210;
const INITIAL_SCALE = 30;

const Handle = () => (
  <div className="size-2.5 rounded-sm bg-white border-2 border-blue-500 shadow" />
);

const handleWrapStyle: CSSProperties = {
  width: 14,
  height: 14,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};

type Box = { x: number; y: number; width: number; height: number };
type FormValues = { variant: WatermarkVariant; opacity: number };

const PictureWatermarkModal = ({
  isOpen,
  setIsOpen,
  data,
  onApply,
}: {
  isOpen: boolean;
  setIsOpen: Dispatch<SetStateAction<boolean>>;
  data: PictureRow;
  onApply?: (config: WatermarkConfig) => void;
}) => {
  const {
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { isSubmitting },
  } = useForm<FormValues>({
    defaultValues: { variant: 'white', opacity: 25 },
  });

  const variant = useWatch({ control, name: 'variant' });
  const opacity = useWatch({ control, name: 'opacity' });

  const [box, setBox] = useState<Box | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const lastWidthRef = useRef<number | null>(null);

  const handleClose = () => {
    setBox(null);
    setSubmitError(null);
    lastWidthRef.current = null;
    reset();
  };

  useEffect(() => {
    if (!isOpen) return;

    const init = () => {
      const el = containerRef.current;
      if (!el) return;
      const { width, height } = el.getBoundingClientRect();
      if (width === 0) {
        requestAnimationFrame(init);
        return;
      }
      const w = width * (INITIAL_SCALE / 100);
      const h = w / WATERMARK_ASPECT;
      lastWidthRef.current = width;
      setBox({
        x: width / 2 - w / 2,
        y: height * 0.8 - h / 2,
        width: w,
        height: h,
      });
    };

    requestAnimationFrame(init);
  }, [isOpen]);

  // Rescale box when container size changes (window resize, modal reflow)
  // so the watermark stays put relative to the image instead of drifting.
  useEffect(() => {
    if (!isOpen) return;
    const el = containerRef.current;
    if (!el) return;

    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (!width) return;
      const prevWidth = lastWidthRef.current;
      lastWidthRef.current = width;
      if (!prevWidth || prevWidth === width) return;

      const scale = width / prevWidth;
      setBox((prev) =>
        prev
          ? {
              x: prev.x * scale,
              y: prev.y * scale,
              width: prev.width * scale,
              height: prev.height * scale,
            }
          : prev,
      );
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [isOpen]);

  const handleFormSubmit = useCallback(
    (e: SyntheticEvent) =>
      handleSubmit(async (formData: FormValues) => {
        const el = containerRef.current;
        if (!el || !box) return;
        setSubmitError(null);

        const { width, height } = el.getBoundingClientRect();
        const config: WatermarkConfig = {
          x: ((box.x + box.width / 2) / width) * 100,
          y: ((box.y + box.height / 2) / height) * 100,
          scale: (box.width / width) * 100,
          opacity: formData.opacity,
          variant: formData.variant,
        };

        try {
          const res = await fetch(`/api/v1/pictures/${data.id}/watermark`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(config),
          });
          if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            setSubmitError(errData?.message ?? 'Failed to apply watermark.');
          } else {
            onApply?.(config);
            setIsOpen(false);
          }
        } catch (error) {
          console.log(error);
          setSubmitError('Unexpected error.');
        }
      })(e),
    [box, data.id, handleSubmit, onApply, setIsOpen],
  );

  const imageUrl = generatePictureUrl(data.storageVersion, data.image, 'full');

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        handleClose();
        setIsOpen(false);
      }}
      closeOnBackgroundClick={false}
      withCloseButton
      label="Place Watermark"
    >
      <h2 className="text-lg font-bold mb-4">Place Watermark</h2>

      <form onSubmit={handleFormSubmit} className="relative mb-4">
        {isSubmitting && (
          <div className="rounded-xl absolute left-0 top-0 right-0 bottom-0 bg-sp-gray-200/75 dark:bg-sp-gray-600/75 z-10 flex flex-col gap-4 items-center justify-center">
            <LoadingAnimationCircle />
            <span>Applying watermark...</span>
          </div>
        )}
        {/* Canvas */}
        <div
          className="relative w-full mb-4"
          style={{ aspectRatio: data.aspectRatio ?? undefined }}
        >
          <div className="absolute inset-0 rounded-[11px] overflow-hidden">
            {data.status !== 'processing' && (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl}
                  alt="Picture preview"
                  className="w-full h-full object-cover pointer-events-none"
                  draggable={false}
                />
              </>
            )}
          </div>

          <div ref={containerRef} className="absolute inset-0">
            {box && (
              <Rnd
                position={{ x: box.x, y: box.y }}
                size={{ width: box.width, height: box.height }}
                bounds="parent"
                lockAspectRatio={WATERMARK_ASPECT}
                enableResizing={{
                  top: false,
                  right: false,
                  bottom: false,
                  left: false,
                  topLeft: true,
                  topRight: true,
                  bottomLeft: true,
                  bottomRight: true,
                }}
                resizeHandleComponent={{
                  topLeft: <Handle />,
                  topRight: <Handle />,
                  bottomLeft: <Handle />,
                  bottomRight: <Handle />,
                }}
                resizeHandleStyles={{
                  topLeft: { ...handleWrapStyle, left: -7, top: -7 },
                  topRight: { ...handleWrapStyle, right: -7, top: -7 },
                  bottomLeft: { ...handleWrapStyle, left: -7, bottom: -7 },
                  bottomRight: { ...handleWrapStyle, right: -7, bottom: -7 },
                }}
                onDragStop={(_, d) =>
                  setBox((prev) => (prev ? { ...prev, x: d.x, y: d.y } : null))
                }
                onResizeStop={(_, _dir, ref, _delta, pos) => {
                  const el = containerRef.current;
                  if (!el) return;
                  const w = ref.offsetWidth;
                  setBox({
                    x: pos.x,
                    y: pos.y,
                    width: w,
                    height: ref.offsetHeight,
                  });
                }}
              >
                <div
                  className="w-full h-full border-white/70 cursor-grab active:cursor-grabbing rounded-sm"
                  style={{ boxShadow: '0 0 0 1px rgba(0,0,0,0.4)' }}
                >
                  <Watermark
                    variant={variant}
                    className="w-full h-auto"
                    style={{ opacity: opacity / 100 }}
                  />
                </div>
              </Rnd>
            )}
          </div>
        </div>

        <WarningBlock>
          <ul className="list-disc pl-4 flex flex-col gap-1">
            <li>
              Drag the watermark to move it, use the corners to resize it.
            </li>
            <li>
              Keep it clear of the aircraft and other key details. A watermark
              that obstructs or distracts from the subject is a rejection
              reason.
            </li>
            <li>
              Applying is permanent: the watermark is burned into the image and
              cannot be moved or removed afterwards.
            </li>
          </ul>
        </WarningBlock>

        {/* Controls */}
        <div className="flex flex-col md:flex-row md:justify-between gap-4 mt-6">
          <div className="flex flex-wrap gap-3 items-start">
            <Button
              icon={faMoon}
              text="Dark"
              variant={variant === 'dark' ? 'blue' : 'neutral'}
              onClick={() => setValue('variant', 'dark')}
            />
            <Button
              icon={faSun}
              text="White"
              variant={variant === 'white' ? 'blue' : 'neutral'}
              onClick={() => setValue('variant', 'white')}
            />

            <div className="flex flex-col gap-1 min-w-35">
              <span className="text-sm text-sp-gray-500 dark:text-sp-gray-400">
                Opacity: {opacity}%
              </span>
              <Controller
                name="opacity"
                control={control}
                render={({ field }) => (
                  <Slider
                    value={field.value}
                    onChange={field.onChange}
                    max={50}
                  />
                )}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 items-end justify-end">
            {submitError && (
              <span className="text-sm text-red-500 self-center">
                {submitError}
              </span>
            )}
            <Button
              text="Cancel"
              icon={faXmark}
              variant="red"
              disabled={isSubmitting}
              onClick={() => setIsOpen(false)}
            />
            <Button
              text={isSubmitting ? 'Applying...' : 'Apply'}
              icon={faCheck}
              variant="green"
              submit
              disabled={isSubmitting}
            />
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default PictureWatermarkModal;
