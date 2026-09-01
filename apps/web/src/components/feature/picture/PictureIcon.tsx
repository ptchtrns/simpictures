'use client';

import PictureDisplay from './PictureDisplay';
import { blurHashToDataURL } from '@/lib/utils/pixelsToBase64';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMedal } from '@fortawesome/free-solid-svg-icons';
import type { PictureEntryData } from './usePictureDetails';
import { getPictureTitle } from '@simpictures/shared';
import clsx from 'clsx';

const PictureIcon = ({ data }: { data: PictureEntryData }) => {
  const previewHash = data.previewHash;
  const dataURL = blurHashToDataURL(previewHash ?? undefined) || '';

  return (
    <Link
      href={
        data.status === 'accepted'
          ? `/picture/${data.id}`
          : `/picture/preview/${data.previewUuid}`
      }
      prefetch={false}
      className={clsx(
        `block w-full bg-white dark:bg-sp-gray-700 rounded-xl overflow-visible outline-hidden border focus-visible:ring-3`,
        data.status === 'rejected'
          ? 'border-sp-red-400'
          : 'border-sp-gray-200 hover:border-sp-gray-300 dark:border-sp-gray-600 dark:hover:border-sp-gray-500',
      )}
      scroll={false}
    >
      <div className="overflow-hidden rounded-[11px]">
        <PictureDisplay
          image={data.image}
          alt={getPictureTitle(
            { ...data, username: data.userUsername },
            { seo: true },
          )}
          aspectRatio={'16/9'}
          isProcessing={data.status === 'processing'}
          removed={!!data.isRemoved}
          storageVersion={data.storageVersion}
          previewHash={dataURL}
          size="small"
          className="aspect-video"
        />
      </div>
      <div className="flex items-center gap-2 px-3 p-1">
        <span className="text-sm text-sp-gray-500 dark:text-sp-gray-400 grow min-w-0 line-clamp-1 break-all">
          by {data.userUsername}
        </span>
        {data.highlightStatus === 'highlighted' && (
          <FontAwesomeIcon
            aria-hidden="true"
            icon={faMedal}
            className="text-sp-gold shrink-0"
          />
        )}
      </div>
    </Link>
  );
};

export default PictureIcon;
