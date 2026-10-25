'use client';

import Image, { ImageProps } from 'next/image';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import FullscreenViewer from '@/components/common/FullscreenViewer';

type MDXImageProps = Omit<ImageProps, 'alt'> & {
  alt?: string;
};

const MDXImage = ({ alt, ...rest }: MDXImageProps) => {
  const [fullscreen, setFullscreen] = useState(false);

  return (
    <>
      <Image
        width={1000}
        height={1000}
        className="w-full xl:max-w-[70%] max-h-[90vh] h-auto object-cover rounded-lg my-6 cursor-zoom-in"
        alt={alt || ''}
        {...rest}
        quality={100}
        onClick={() => setFullscreen(true)}
      />
      {fullscreen &&
        createPortal(
          <FullscreenViewer
            fullscreen={fullscreen}
            setFullscreen={setFullscreen}
          >
            <Image
              src={rest.src as string}
              alt={alt || ''}
              width={1920}
              height={1080}
              quality={100}
              draggable={false}
              className="w-auto h-auto max-w-[calc(100vw-2*var(--fullscreen-gap))] max-h-[calc(100dvh-2*var(--fullscreen-gap))]"
            />
          </FullscreenViewer>,
          document.body,
        )}
    </>
  );
};

export default MDXImage;
