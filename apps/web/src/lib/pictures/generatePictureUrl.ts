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
