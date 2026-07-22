import 'server-only';

import { ok, err } from '@/lib/utils/result';
import type SessionUser from '@/types/SessionUser';
import {
  selectClaimedPictureForScreener,
  selectAndClaimOldestQueuedPicture,
  selectClaimedEscalatedPictureForScreener,
  selectAndClaimOldestEscalatedPicture,
  selectSubmissionQueueCounts,
} from '@/db/queries/pictures';

export async function pullSubmission(user: SessionUser) {
  const existing = await selectClaimedPictureForScreener(user.id);
  if (existing) return ok({ previewUuid: existing.previewUuid });

  const claimed = await selectAndClaimOldestQueuedPicture(user.id);
  if (!claimed) return err({ reason: 'NoSubmissionsAvailable' as const });

  return ok({ previewUuid: claimed.previewUuid });
}

export async function getPulledSubmission(user: SessionUser) {
  const existing = await selectClaimedPictureForScreener(user.id);
  return ok(existing ? { previewUuid: existing.previewUuid } : null);
}

export async function pullEscalatedSubmission(user: SessionUser) {
  const existing = await selectClaimedEscalatedPictureForScreener(user.id);
  if (existing) return ok({ previewUuid: existing.previewUuid });

  const claimed = await selectAndClaimOldestEscalatedPicture(user.id);
  if (!claimed) return err({ reason: 'NoSubmissionsAvailable' as const });

  return ok({ previewUuid: claimed.previewUuid });
}

export async function getPulledEscalatedSubmission(user: SessionUser) {
  const existing = await selectClaimedEscalatedPictureForScreener(user.id);
  return ok(existing ? { previewUuid: existing.previewUuid } : null);
}

export async function getSubmissionQueueCounts() {
  return ok(await selectSubmissionQueueCounts());
}
