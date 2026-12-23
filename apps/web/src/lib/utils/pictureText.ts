import {
  generatePictureUrl,
  getPictureTitle,
  getRatioInfo,
  type RatioString,
} from '@simpictures/shared';
import type { PictureRow } from '@/db/queries/pictures';
import type { PreviewImage } from './pageMetadata';

type DescribedPicture = Pick<
  PictureRow,
  | 'category'
  | 'subcategory'
  | 'aircraftName'
  | 'aircraftRegistration'
  | 'airlineName'
  | 'locationAirportIcao'
  | 'locationAirportName'
  | 'locationString'
  | 'departureAirportIcao'
  | 'arrivalAirportIcao'
  | 'flightsimName'
  | 'userUsername'
  | 'description'
>;

// Shorter texts by the author say too little on their own
const MIN_DESCRIPTION_LENGTH = 50;
const MAX_DESCRIPTION_LENGTH = 200;

const truncate = (text: string) =>
  text.length <= MAX_DESCRIPTION_LENGTH
    ? text
    : `${text.slice(0, MAX_DESCRIPTION_LENGTH).replace(/\s+\S*$/, '')}…`;

/*
 * Description of a picture for search results and social previews: the
 * author's text, completed from the metadata when it is missing or short.
 */
export const pictureDescription = (picture: DescribedPicture) => {
  const text = (picture.description ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length >= MIN_DESCRIPTION_LENGTH) return truncate(text);

  const title = getPictureTitle(
    { ...picture, username: picture.userUsername },
    { seo: true },
  );
  const details = [
    picture.airlineName && `operated by ${picture.airlineName}`,
    picture.aircraftRegistration &&
      `registration ${picture.aircraftRegistration}`,
    picture.departureAirportIcao &&
      picture.arrivalAirportIcao &&
      `flying from ${picture.departureAirportIcao} to ${picture.arrivalAirportIcao}`,
    picture.locationAirportName && `taken at ${picture.locationAirportName}`,
  ];
  const generated = `${[title, ...details].filter(Boolean).join(', ')}.`;
  if (!text) return truncate(generated);
  return truncate(`${text}${/[.!?]$/.test(text) ? '' : '.'} ${generated}`);
};

/* Social preview of a picture. */
export const pictureImage = (picture: PictureRow): PreviewImage => ({
  url: generatePictureUrl(picture.storageVersion, picture.image, 'full'),
  ...getRatioInfo(picture.aspectRatio as RatioString).sizes.full,
  alt: getPictureTitle(
    { ...picture, username: picture.userUsername },
    { seo: true },
  ),
});
