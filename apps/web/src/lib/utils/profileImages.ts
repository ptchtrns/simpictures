import { PlaceholderValue } from 'next/dist/shared/lib/get-img-props';
import { blurHashToDataURL } from './pixelsToBase64';

export function isBannerColor(input: string) {
  const hexColorPattern = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{8})$/;
  return hexColorPattern.test(input);
}

export const generateBannerUrl = (uuid: string, storageVersion: 1 | 2, size: 'small' | 'full') => {
  if (storageVersion === 1) {
    return `https://d1whumh1lk94b9.cloudfront.net/${uuid}.jpg`;
  } else if (storageVersion === 2) {
    if (size === 'full') {
      return `https://cdn.simpictures.com/banners/v2/${uuid}/full.jpg`;
    } else if (size === 'small') {
      return `https://cdn.simpictures.com/banners/v2/${uuid}/small.webp`;
    }
  }
  return '';
};

export const generatePfpUrl = (pfp: string | null, storageVersion: 1 | 2, size: 'small' | 'full') => {
  if (storageVersion === 1) {
    return pfp
      ? `https://d857qi8ux23to.cloudfront.net/${pfp}.jpg`
      : 'https://d857qi8ux23to.cloudfront.net/default.jpg';
  } else if (storageVersion === 2) {
    if (size === 'full') {
      return pfp
        ? `https://cdn.simpictures.com/avatars/v2/${pfp}/full.jpg`
        : 'https://cdn.simpictures.com/avatars/v2/default/full.jpg';
    } else if (size === 'small') {
      return pfp
        ? `https://cdn.simpictures.com/avatars/v2/${pfp}/small.webp`
        : 'https://cdn.simpictures.com/avatars/v2/default/small.webp';
    }
  }
  return '';
};

export function generatePfpWithPreview(
  pfp: string | null,
  previewHash: string | null,
  storageVersion: 1 | 2,
  size: "small" | "full"
): { src: string; placeholder?: PlaceholderValue; blurDataURL?: string } {
  return {
    src: generatePfpUrl(pfp, storageVersion, size),
    placeholder: 'blur',
    blurDataURL: blurHashToDataURL(
      previewHash ?? 'U6Op*|t700%MxuRjayxu00ay~qayayxuofIU',
    ),
  };
}
