// Fallback banner when a user has no banner image. Mirrors the users.banner
// column default.
export const DEFAULT_BANNER_COLOR = '#1da4de';

/*
 * Read once at load. Only the web app builds these URLs, and mostly in client
 * components, so the NEXT_PUBLIC_ prefix is what gets the value inlined into
 * the browser bundle. Locally it points at the MiniStack cdn bucket, in
 * production at CloudFront; see apps/web/.env.example.
 */
const CDN_BASE_URL = (process.env.NEXT_PUBLIC_CDN_BASE_URL ?? '').replace(
  /\/+$/,
  '',
);

const sizeFile = (size: 'full' | 'small') =>
  size === 'full' ? 'full.jpg' : 'small.webp';

export const generatePictureUrl = (
  storageVersion: 1 | 2,
  image: string,
  size: 'full' | 'small',
) => {
  return `${CDN_BASE_URL}/pictures/v${storageVersion}/${image}/${sizeFile(size)}`;
};

export const generateBannerUrl = (
  uuid: string,
  storageVersion: 1 | 2,
  size: 'small' | 'full',
) => {
  return `${CDN_BASE_URL}/banners/v${storageVersion}/${uuid}/${sizeFile(size)}`;
};

export const generatePfpUrl = (
  pfp: string | null,
  storageVersion: 1 | 2,
  size: 'small' | 'full',
) => {
  const key = pfp ?? 'default';
  const version = pfp === null ? 2 : storageVersion;
  return `${CDN_BASE_URL}/avatars/v${version}/${key}/${sizeFile(size)}`;
};
