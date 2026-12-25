import {
  generatePictureUrl,
  getPictureTitle,
  getRatioInfo,
  type RatioString,
} from '@simpictures/shared';
import type { PictureSummary } from '@/db/queries/data';
import type { PreviewImage } from './pageMetadata';

type FeaturedPicture = NonNullable<PictureSummary['featured']>;

/* What a featured picture shows, for its alt text. */
export const featuredPictureTitle = (picture: FeaturedPicture) =>
  getPictureTitle(picture, { seo: true });

/* Social preview of an entry page, the default one without a picture. */
export const featuredImage = ({
  featured,
}: Pick<PictureSummary, 'featured'>): PreviewImage | undefined =>
  featured
    ? {
        url: generatePictureUrl(
          featured.storageVersion,
          featured.image,
          'full',
        ),
        ...getRatioInfo((featured.aspectRatio ?? '16/9') as RatioString).sizes
          .full,
        alt: featuredPictureTitle(featured),
      }
    : undefined;
