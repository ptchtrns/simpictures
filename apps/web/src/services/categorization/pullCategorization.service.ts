import 'server-only';

import { ok, err } from '@/lib/utils/result';
import type SessionUser from '@/types/SessionUser';
import {
  selectClaimedPictureForCategorization,
  selectAndClaimUncategorizedPicture,
  selectUncategorizedPictureCounts,
} from '@/db/queries/pictures';

export async function pullCategorization(user: SessionUser) {
  const existing = await selectClaimedPictureForCategorization(user.id);
  if (existing) return ok({ previewUuid: existing.previewUuid });

  const claimed = await selectAndClaimUncategorizedPicture(user.id);
  if (!claimed) return err({ reason: 'NoPicturesAvailable' as const });

  return ok({ previewUuid: claimed.previewUuid });
}

export async function getPulledCategorization(user: SessionUser) {
  const existing = await selectClaimedPictureForCategorization(user.id);
  return ok(existing ? { previewUuid: existing.previewUuid } : null);
}

export async function getCategorizationCounts() {
  return ok(await selectUncategorizedPictureCounts());
}
