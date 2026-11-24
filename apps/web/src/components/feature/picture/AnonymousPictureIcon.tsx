'use client';

import { useState } from 'react';
import { getPictureTitle } from '@simpictures/shared';
import { blurHashToDataURL } from '@/lib/utils/pixelsToBase64';
import PictureDisplay from './PictureDisplay';
import PictureFullscreen from './PictureFullscreen';
import type { PictureEntryData } from './pictureQueries';

/** Picture without its author, opens only the image itself. */
const AnonymousPictureIcon = ({ data }: { data: PictureEntryData }) => {
  const [fullscreen, setFullscreen] = useState(false);
  const title = getPictureTitle(data, { seo: true });
  const previewHash = blurHashToDataURL(data.previewHash ?? undefined) || '';
  const isProcessing = data.status === 'processing';

  return (
    <>
      <button
        type="button"
        aria-label={`View ${title} in fullscreen`}
        disabled={!!data.isRemoved || isProcessing}
        onClick={() => setFullscreen(true)}
        className="block w-full bg-white dark:bg-sp-gray-700 rounded-xl outline-hidden border focus-visible:ring-3 border-sp-gray-200 enabled:cursor-pointer enabled:hover:border-sp-gray-300 dark:border-sp-gray-600 dark:enabled:hover:border-sp-gray-500"
      >
        <PictureDisplay
          image={data.image}
          alt={title}
          aspectRatio="16/9"
          isProcessing={isProcessing}
          removed={!!data.isRemoved}
          storageVersion={data.storageVersion}
          previewHash={previewHash}
          size="small"
          className="aspect-video"
        />
      </button>
      <PictureFullscreen
        fullscreen={fullscreen}
        setFullscreen={setFullscreen}
        image={data.image}
        alt={title}
        aspectRatio={data.aspectRatio}
        previewHash={previewHash}
        noRounded
        storageVersion={data.storageVersion}
      />
    </>
  );
};

export default AnonymousPictureIcon;
