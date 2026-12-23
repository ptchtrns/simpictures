import { MetadataRoute } from 'next';
import { cacheLife } from 'next/cache';
import { generatePictureUrl } from '@simpictures/shared';
import {
  selectAcceptedPictureCount,
  selectAcceptedPicturesInRange,
} from '@/db/queries/pictures';
import { absoluteUrl } from '@/lib/utils/pageMetadata';
import { SITEMAP_SIZE, sitemapIds } from '@/lib/utils/sitemapBatches';

export async function generateSitemaps() {
  return sitemapIds(await selectAcceptedPictureCount());
}

const pictureEntries = async (id: number): Promise<MetadataRoute.Sitemap> => {
  'use cache';
  cacheLife('hours');

  const pictures = await selectAcceptedPicturesInRange(
    id * SITEMAP_SIZE,
    SITEMAP_SIZE,
  );
  return pictures.map((picture) => ({
    url: absoluteUrl(`/picture/${picture.id}`),
    lastModified: new Date(picture.lastModified),
    images: [generatePictureUrl(picture.storageVersion, picture.image, 'full')],
  }));
};

export default async function sitemap(props: { id: Promise<string> }) {
  return await pictureEntries(Number(await props.id));
}
