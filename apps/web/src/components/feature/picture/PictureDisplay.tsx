'use client';

import { useDoubleClick } from '@/hooks/useDoubleClick';
import { colorPlaceholder } from '@/lib/pictures/colorPlaceholder';
import { generatePictureUrl } from '@/lib/pictures/generatePictureUrl';
import { faHeart } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Image from 'next/image';
import { useRef } from 'react';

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
      className={`w-full relative ${onClick && 'cursor-pointer'} ${className}`}
      style={{ aspectRatio: aspectRatio }}
      ref={pictureDisplayRef}
    >
      {showHeart && (
        <FontAwesomeIcon
          icon={faHeart}
          className="absolute top-1/2 left-1/2 text-7xl md:text-9xl z-10 text-sp-red-400 animate-heart"
          style={{ filter: 'drop-shadow(0 0 16px rgba(255, 255, 255, 0.1))' }}
        />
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
