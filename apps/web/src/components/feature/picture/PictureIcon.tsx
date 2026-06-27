'use client';

import PictureDisplay from './PictureDisplay';
import { blurHashToDataURL } from '@/lib/utils/pixelsToBase64';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMedal } from '@fortawesome/free-solid-svg-icons';
import { PictureListItem } from './PictureListProvider';
import { getPictureTitle } from '@simpictures/shared';

const PictureIcon = ({ data }: { data: PictureListItem }) => {
  const previewHash = data.previewHash;
  const dataURL = blurHashToDataURL(previewHash) || '';

  return (
    <Link
      href={
        data.isPublished
          ? `/picture/${data.id}`
          : `/picture/preview/${data.previewUuid}`
      }
      className={`block w-full bg-white dark:bg-sp-gray-700 rounded-xl overflow-visible outline-hidden border ${data.moderationStatus === 'rejected' ? 'border-sp-red-400' : 'border-sp-gray-200 hover:border-sp-gray-300 dark:border-sp-gray-600 dark:hover:border-sp-gray-500'} group focus-visible:ring-4`}
      scroll={false}
    >
      <div className="overflow-hidden rounded-[11px]">
        <PictureDisplay
          image={data.image}
          alt={getPictureTitle({
            category: data.category,
            subcategory: data.subcategory,
            aircraftName: data.aircraftName,
            locationAirportIcao: data.locationAirportIcao,
            locationString: data.locationString,
            flightsimName: data.flightsimName,
            username: data.username,
          })}
          aspectRatio={'16/9'}
          isProcessing={data.moderationStatus === 'processing'}
          cancelled={!!data.isCancelled}
          storageVersion={data.storageVersion}
          previewHash={dataURL}
          size="small"
          className="group-hover:scale-[101%] transition-all duration-400 ease-out aspect-video"
        />
      </div>
      <div className="flex items-center gap-2 px-3 p-1">
        <span className="text-sm text-sp-gray-500 dark:text-sp-gray-400 grow">
          by {data.username}
        </span>
        {data.isHighlighted && (
          <FontAwesomeIcon
            aria-hidden="true"
            icon={faMedal}
            className="text-sp-gold"
          />
        )}
      </div>
    </Link>
  );
};

export default PictureIcon;
