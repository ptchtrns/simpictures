import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { generatePictureUrl } from '@simpictures/shared';
import { blurHashToDataURL } from '@/lib/utils/pixelsToBase64';

// Thumbnail with a few lines of screening details, linking to the picture
const ScreeningPictureRow = ({
  href,
  pictureId,
  image,
  storageVersion,
  previewHash,
  title,
  children,
}: {
  href: string;
  pictureId: number;
  image: string;
  storageVersion: 1 | 2;
  previewHash: string | null;
  title: ReactNode;
  children?: ReactNode;
}) => {
  const blurDataURL = blurHashToDataURL(previewHash ?? undefined);

  return (
    <Link href={href} className="flex items-center gap-4 group">
      <div className="relative w-24 aspect-video shrink-0 overflow-hidden rounded-lg bg-sp-gray-200 dark:bg-sp-gray-600">
        <Image
          src={generatePictureUrl(storageVersion, image, 'small')}
          alt={`Picture ID ${pictureId}`}
          fill
          className="object-cover"
          placeholder={blurDataURL ? 'blur' : 'empty'}
          blurDataURL={blurDataURL}
          unoptimized
        />
      </div>
      <div className="flex flex-col min-w-0">
        <span className="group-hover:link-underline">{title}</span>
        {children}
      </div>
    </Link>
  );
};

export default ScreeningPictureRow;
