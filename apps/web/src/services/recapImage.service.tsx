import 'server-only';

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import sharp from 'sharp';
import { generatePictureUrl } from '@simpictures/shared';
import RecapImage, {
  RECAP_IMAGE_SIZE,
  RECAP_PHOTO_SIZE,
} from '@/components/feature/recap/RecapImage';
import type { RecapPictureRow } from '@/db/queries/recap';
import type { SessionUserRow } from '@/db/queries/sessions';
import { getMemberRecap } from './recap.service';

// The copy next/font loads is not in a format next/og can read
const loadFonts = () =>
  Promise.all([
    readFile(join(process.cwd(), 'src/assets/fonts/Mulish-Regular.ttf')),
    readFile(join(process.cwd(), 'src/assets/fonts/Mulish-Black.ttf')),
  ]);

const PHOTO_TIMEOUT_MS = 5000;

/* Scaled down data URL of a picture, null when it cannot be loaded. */
const loadPhoto = async ({ storageVersion, image }: RecapPictureRow) => {
  try {
    const response = await fetch(
      generatePictureUrl(storageVersion, image, 'full'),
      { signal: AbortSignal.timeout(PHOTO_TIMEOUT_MS) },
    );
    if (!response.ok) return null;
    const photo = await sharp(await response.arrayBuffer())
      .resize(RECAP_PHOTO_SIZE)
      .jpeg({ quality: 90 })
      .toBuffer();
    return `data:image/jpeg;base64,${photo.toString('base64')}`;
  } catch {
    return null;
  }
};

/* PNG of the member's year, null when they published nothing in it. */
export async function renderRecapImage(
  year: number,
  { id, username }: Pick<SessionUserRow, 'id' | 'username'>,
) {
  const recap = await getMemberRecap(year, id);
  if (!recap) return null;

  const [mostLiked] = recap.pictures;
  const [[regular, black], photo] = await Promise.all([
    loadFonts(),
    mostLiked ? loadPhoto(mostLiked) : null,
  ]);
  const image = new ImageResponse(
    <RecapImage year={year} username={username} photo={photo} recap={recap} />,
    {
      ...RECAP_IMAGE_SIZE,
      fonts: [
        { name: 'Mulish', data: regular, weight: 400 },
        { name: 'Mulish', data: black, weight: 900 },
      ],
    },
  );
  return await image.arrayBuffer();
}
