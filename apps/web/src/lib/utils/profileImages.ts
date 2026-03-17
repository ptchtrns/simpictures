import { PlaceholderValue } from 'next/dist/shared/lib/get-img-props';
import { blurHashToDataURL } from './pixelsToBase64';

export function isBannerColor(input: string) {
  const hexColorPattern = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{8})$/;
  return hexColorPattern.test(input);
}

export function getBannerUrlByUuid(uuid: string) {
  return `https://d1whumh1lk94b9.cloudfront.net/${uuid}.jpg`;
}

/**
 *
 * @param banner from database
 * @returns css for banner
 */
export function banner(banner: string) {
  return !isBannerColor(banner)
    ? {
        backgroundImage: `linear-gradient(to top, rgba(0, 0, 0, 0.3), rgba(0, 0, 0, 0)), url(${getBannerUrlByUuid(banner)})`,
      }
    : {
        background: `linear-gradient(to top, rgba(0, 0, 0, 0.2), rgba(0, 0, 0, 0)), ${banner}`,
      };
}

/**
 *
 * @param pfp from database, uuid or null
 * @returns pfp url string
 */
export function pfpUrl(pfp: string | null) {
  return pfp
    ? 'https://d857qi8ux23to.cloudfront.net/' + pfp + '.jpg'
    : 'https://d857qi8ux23to.cloudfront.net/default.jpg';
}

export function pfpWithPreview(
  pfp: string | null,
  previewHash: string | null,
): { src: string; placeholder?: PlaceholderValue; blurDataURL?: string } {
  return {
    src: pfpUrl(pfp),
    placeholder: 'blur',
    blurDataURL: blurHashToDataURL(
      previewHash ?? 'U6Op*|t700%MxuRjayxu00ay~qayayxuofIU',
    ),
  };
}
