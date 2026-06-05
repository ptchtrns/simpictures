'use client';

import { useDoubleClick } from '@/lib/hooks/useDoubleClick';
import { colorPlaceholder } from '@/lib/utils/colorPlaceholder';
import { generatePictureUrl } from '@simpictures/shared';
import { faHeart } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Image from 'next/image';
import { useRef } from 'react';
import { cn } from '@/lib/utils/cn';

export default function PictureDisplay({
  image,
  alt,
  aspectRatio,
  previewHash,
  noRounded,
  isProcessing,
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
  aspectRatio: string;
  previewHash: string;
  noRounded?: boolean;
  isProcessing?: boolean;
  storageVersion: 1 | 2;
  size: 'full' | 'small';
  priority?: boolean;
  draggable?: boolean;
  onClick?: (e: MouseEvent | TouchEvent) => void;
  onDoubleClick?: (e: MouseEvent | TouchEvent) => void;
  showHeart?: boolean;
  showGrid?: boolean;
  className?: string;
}) {
  const src = generatePictureUrl(storageVersion, image, size);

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

  return (
    <div
      className={cn('w-full relative', onClick && 'cursor-pointer', className)}
      style={{ aspectRatio: aspectRatio }}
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
          <div
            className="absolute top-0 bottom-0 w-px bg-white/40"
            style={{ left: '33.333%' }}
          />
          <div
            className="absolute top-0 bottom-0 w-px bg-white/40"
            style={{ left: '66.666%' }}
          />
          <div
            className="absolute left-0 right-0 h-px bg-white/40"
            style={{ top: '33.333%' }}
          />
          <div
            className="absolute left-0 right-0 h-px bg-white/40"
            style={{ top: '66.666%' }}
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
              width: `33.3%`,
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
              height: `33.3%`,
            }}
          />
        </div>
      )}
      <Image
        src={isProcessing ? colorPlaceholder(aspectRatio) : src}
        alt={alt}
        fill={true}
        className={`object-cover ${!noRounded && 'rounded-[11px]'}`}
        placeholder={isProcessing ? colorPlaceholder(aspectRatio) : 'blur'}
        blurDataURL={isProcessing ? undefined : previewHash}
        priority={priority}
        draggable={draggable}
      />
    </div>
  );
}
