import 'server-only';

import { s3Delete } from '@/services/s3.service';

const directoryOf = { avatar: 'avatars', banner: 'banners' } as const;

/*
 * Drops every object a processed profile image is made of. Only called once a
 * replacement is live or the image is being removed, so nothing that is still
 * being served is ever deleted.
 */
export async function deleteProfileImageObjects(
  imageType: 'avatar' | 'banner',
  key: string,
  storageVersion: number,
): Promise<void> {
  const directory = `${directoryOf[imageType]}/v${storageVersion}`;
  await s3Delete('simpictures-processed', `${directory}/${key}.jpg`);
  await s3Delete('simpictures-cdn', `${directory}/${key}/full.jpg`);
  await s3Delete('simpictures-cdn', `${directory}/${key}/small.webp`);
}
