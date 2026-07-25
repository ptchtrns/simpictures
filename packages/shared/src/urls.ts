export const generatePictureUrl = (
  storageVersion: 1 | 2,
  image: string,
  size: 'full' | 'small',
) => {
  if (storageVersion === 1) {
    return `https://d1ikoftgz8tdc3.cloudfront.net/${image}.jpg`;
  } else if (storageVersion === 2) {
    if (size === 'full') {
      return `https://cdn.simpictures.com/pictures/v2/${image}/full.jpg`;
    } else if (size === 'small') {
      return `https://cdn.simpictures.com/pictures/v2/${image}/small.webp`;
    }
  }
  return '';
};

export const generateBannerUrl = (
  uuid: string,
  storageVersion: 1 | 2,
  size: 'small' | 'full',
) => {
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

export const generatePfpUrl = (
  pfp: string | null,
  storageVersion: 1 | 2,
  size: 'small' | 'full',
) => {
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
