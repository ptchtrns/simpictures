'use client';

import { useDoubleClick } from '@/lib/hooks/useDoubleClick';
import { generatePictureUrl } from '@simpictures/shared';
import { faHeart } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Image from 'next/image';
import { useRef } from 'react';
import { cn } from '@/lib/utils/cn';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';

const PictureDisplay = ({
  image,
  alt,
  aspectRatio,
  previewHash,
  noRounded,
  isProcessing,
  removed,
  storageVersion,
  size,
  priority = false,
  draggable = true,
  onClick,
  onDoubleClick,
  showHeart = false,
  showGrid = false,
  className,
}: {
  image: string;
  alt: string;
  aspectRatio: string | null;
  previewHash: string | null;
  noRounded?: boolean;
  isProcessing?: boolean;
  removed?: boolean;
  storageVersion: 1 | 2;
  size: 'full' | 'small';
  priority?: boolean;
  draggable?: boolean;
  onClick?: (e: MouseEvent | TouchEvent) => void;
  onDoubleClick?: (e: MouseEvent | TouchEvent) => void;
  showHeart?: boolean;
  showGrid?: boolean;
  className?: string;
}) => {
  const src = generatePictureUrl(storageVersion, image, size);
  const cssAspectRatio = aspectRatio ?? undefined;

  const pictureDisplayRef = useRef<HTMLDivElement | null>(null);

  useDoubleClick({
    ref: pictureDisplayRef,
    latency: 250,
    onSingleClick: (e) => {
      if (onClick) onClick(e);
    },
    onDoubleClick: (e) => {
      if (onDoubleClick) onDoubleClick(e);
    },
  });

  if (removed) {
    return (
      <div
        className={cn(
          'w-full bg-sp-gray-300 dark:bg-sp-gray-700',
          !noRounded && 'rounded-[11px]',
          className,
        )}
        style={{ aspectRatio: cssAspectRatio }}
      />
    );
  }

  if (isProcessing) {
    return (
      <div
        className={cn(
          'w-full bg-sp-gray-300 dark:bg-sp-gray-600 flex items-center justify-center',
          !noRounded && 'rounded-[11px]',
          className,
        )}
        style={{ aspectRatio: cssAspectRatio }}
        ref={pictureDisplayRef}
      >
        <LoadingAnimationCircle size="sm" />
      </div>
    );
  }

  return (
    <div
      className={cn('w-full relative', onClick && 'cursor-pointer', className)}
      style={{ aspectRatio: cssAspectRatio }}
      ref={pictureDisplayRef}
    >
      {showHeart && (
        <FontAwesomeIcon
          aria-hidden="true"
          icon={faHeart}
          className="absolute top-1/2 left-1/2 text-7xl md:text-9xl z-10 text-sp-red-400 animate-heart"
          style={{ filter: 'drop-shadow(0 0 16px rgba(255, 255, 255, 0.1))' }}
        />
      )}
      {showGrid && (
        <div className="absolute inset-0 z-10 pointer-events-none">
          <div className="absolute top-0 bottom-0 left-[33.333%] w-px bg-white/40" />
          <div className="absolute top-0 bottom-0 left-[66.666%] w-px bg-white/40" />
          <div className="absolute left-0 right-0 top-[33.333%] h-px bg-white/40" />
          <div className="absolute left-0 right-0 top-[66.666%] h-px bg-white/40" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 h-px w-[33.3%] bg-white/50" />
          <div className="absolute top-1/2 left-1/2 -translate-y-1/2 w-px h-[33.3%] bg-white/50" />
        </div>
      )}
      <Image
        src={src}
        alt={alt}
        fill={true}
        className={`object-cover ${!noRounded && 'rounded-[11px]'}`}
        placeholder={previewHash ? 'blur' : 'empty'}
        blurDataURL={previewHash || undefined}
        priority={priority}
        draggable={draggable}
        unoptimized
      />
    </div>
  );
};

export default PictureDisplay;
