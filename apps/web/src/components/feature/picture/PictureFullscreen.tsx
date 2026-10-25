import { Dispatch, SetStateAction } from 'react';
import ImageDisplay from './PictureDisplay';
import FullscreenViewer from '@/components/common/FullscreenViewer';

const PictureFullscreen = ({
  fullscreen,
  setFullscreen,
  image,
  alt,
  aspectRatio,
  previewHash,
  storageVersion,
  noRounded,
  isProcessing,
}: {
  fullscreen: boolean;
  setFullscreen: Dispatch<SetStateAction<boolean>>;
  image: string;
  alt: string;
  aspectRatio: string | null;
  previewHash: string | null;
  storageVersion: 1 | 2;
  noRounded?: boolean;
  isProcessing?: boolean;
}) => (
  <FullscreenViewer
    fullscreen={fullscreen}
    setFullscreen={setFullscreen}
    aspectRatio={aspectRatio}
  >
    <ImageDisplay
      image={image}
      alt={alt}
      aspectRatio={aspectRatio}
      previewHash={previewHash}
      isProcessing={isProcessing}
      size="full"
      storageVersion={storageVersion}
      draggable={false}
      noRounded={noRounded}
      className="max-w-full object-contain"
    />
  </FullscreenViewer>
);

export default PictureFullscreen;
