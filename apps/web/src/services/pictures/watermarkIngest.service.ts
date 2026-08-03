import 'server-only';

import { ok, err } from '@/lib/utils/result';
import { getConfig } from '@/lib/config';
import {
  selectPictureForIngest,
  updatePictureOnWatermarkIngest,
} from '@/db/queries/pictures';

type WatermarkIngestPayload = {
  image_key: string;
};

export async function ingestWatermark(payload: WatermarkIngestPayload) {
  const [configError] = getConfig();
  if (configError) return err({ reason: 'Config' as const });

  const { image_key } = payload;

  const picture = await selectPictureForIngest(image_key);
  if (!picture) return err({ reason: 'PictureNotFound' as const });

  await updatePictureOnWatermarkIngest(image_key);

  return ok(undefined);
}
