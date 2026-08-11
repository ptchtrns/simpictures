import 'server-only';

import { ok, err } from '@/lib/utils/result';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  selectClaimedPictureForScreener,
  selectAndClaimOldestQueuedPicture,
  selectClaimedEscalatedPictureForScreener,
  selectAndClaimOldestEscalatedPicture,
  selectSubmissionQueueCounts,
  selectAwaitingSecondOpinionCount,
  selectAvailableForScreenerCount,
} from '@/db/queries/pictures';

export async function pullSubmission(user: SessionUserRow) {
  const existing = await selectClaimedPictureForScreener(user.id);
  if (existing) return ok({ previewUuid: existing.previewUuid });

  const claimed = await selectAndClaimOldestQueuedPicture(user.id);
  if (!claimed) return err({ reason: 'NoSubmissionsAvailable' as const });

  return ok({ previewUuid: claimed.previewUuid });
}

export async function getPulledSubmission(user: SessionUserRow) {
  const existing = await selectClaimedPictureForScreener(user.id);
  return ok(existing ? { previewUuid: existing.previewUuid } : null);
}

export async function pullEscalatedSubmission(user: SessionUserRow) {
  const existing = await selectClaimedEscalatedPictureForScreener(user.id);
  if (existing) return ok({ previewUuid: existing.previewUuid });

  const claimed = await selectAndClaimOldestEscalatedPicture(user.id);
  if (!claimed) return err({ reason: 'NoSubmissionsAvailable' as const });

  return ok({ previewUuid: claimed.previewUuid });
}

export async function getPulledEscalatedSubmission(user: SessionUserRow) {
  const existing = await selectClaimedEscalatedPictureForScreener(user.id);
  return ok(existing ? { previewUuid: existing.previewUuid } : null);
}

export async function getSubmissionQueueCounts(user: SessionUserRow) {
  const [counts, awaitingSecondOpinion, availableForScreener] =
    await Promise.all([
      selectSubmissionQueueCounts(),
      selectAwaitingSecondOpinionCount(),
      selectAvailableForScreenerCount(user.id),
    ]);

  return ok({ ...counts, awaitingSecondOpinion, availableForScreener });
}
