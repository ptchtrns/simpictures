import { MetadataRoute } from 'next';
import {
  selectAcceptedPictureCount,
  selectAcceptedPicturesInRange,
} from '@/db/queries/pictures';
import { getConfig } from '@/lib/config';

const BATCH_SIZE = 50000;

export async function generateSitemaps() {
  const totalPictures = await selectAcceptedPictureCount();
  const numSitemaps = Math.ceil(totalPictures / BATCH_SIZE);
  return Array.from({ length: numSitemaps }, (_, index) => ({ id: index }));
}

export default async function sitemap(props: {
  id: Promise<string>;
}): Promise<MetadataRoute.Sitemap> {
  const id = await props.id;
  const offset = Number(id) * BATCH_SIZE;

  const [configError, config] = getConfig();
  if (configError) throw new Error('Missing config');

  const pictures = await selectAcceptedPicturesInRange(offset, BATCH_SIZE);

  return pictures.map((picture) => ({
    url: `${config.NEXT_PUBLIC_BASE_URL}/picture/${picture.id}`,
    lastModified: new Date(picture.lastModified),
  }));
}
