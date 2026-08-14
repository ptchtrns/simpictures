// Fallback banner when a user has no banner image. Mirrors the users.banner
// column default.
export const DEFAULT_BANNER_COLOR = '#1da4de';

const sizeFile = (size: 'full' | 'small') =>
  size === 'full' ? 'full.jpg' : 'small.webp';

export const generatePictureUrl = (
  storageVersion: 1 | 2,
  image: string,
  size: 'full' | 'small',
) => {
  return `https://cdn.simpictures.com/pictures/v${storageVersion}/${image}/${sizeFile(size)}`;
};

export const generateBannerUrl = (
  uuid: string,
  storageVersion: 1 | 2,
  size: 'small' | 'full',
) => {
  return `https://cdn.simpictures.com/banners/v${storageVersion}/${uuid}/${sizeFile(size)}`;
};

export const generatePfpUrl = (
  pfp: string | null,
  storageVersion: 1 | 2,
  size: 'small' | 'full',
) => {
  const key = pfp ?? 'default';
  const version = pfp === null ? 2 : storageVersion;
  return `https://cdn.simpictures.com/avatars/v${version}/${key}/${sizeFile(size)}`;
};
