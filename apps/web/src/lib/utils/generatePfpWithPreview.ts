import { generatePfpUrl } from '@simpictures/shared';
import { blurHashToDataURL } from './pixelsToBase64';

export function generatePfpWithPreview(
  pfp: string | null,
  previewHash: string | null,
  storageVersion: 1 | 2,
  size: 'small' | 'full',
): {
  src: string;
  placeholder?: 'blur';
  blurDataURL?: string;
  unoptimized: boolean;
} {
  return {
    src: generatePfpUrl(pfp, storageVersion, size),
    placeholder: 'blur',
    blurDataURL: blurHashToDataURL(
      previewHash ?? 'U6Op*|t700%MxuRjayxu00ay~qayayxuofIU',
    ),
    unoptimized: true,
  };
}
