import 'server-only';

import { ok, err } from '@/lib/utils/result';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  selectClaimedPictureForScreener,
  selectAndClaimOldestQueuedPicture,
  selectClaimedEscalatedPictureForScreener,
  selectAndClaimOldestEscalatedPicture,
  selectClaimedCustomFieldPictureForScreener,
  selectAndClaimOldestCustomFieldPicture,
  selectSubmissionQueueCounts,
  selectAwaitingSecondOpinionCount,
  selectAvailableForScreenerCount,
  selectCustomFieldQueueCount,
  selectScreenerVotes,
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

// Submissions where the uploader typed a free-text aircraft/airline instead
// of picking an existing entry. Only database managers may pull these, to
// resolve the field (Save) or reject — see the CustomFieldsUnresolved guard
// in the accept/escalate/skip services.
export async function pullCustomFieldSubmission(user: SessionUserRow) {
  const existing = await selectClaimedCustomFieldPictureForScreener(user.id);
  if (existing) return ok({ previewUuid: existing.previewUuid });

  const claimed = await selectAndClaimOldestCustomFieldPicture(user.id);
  if (!claimed) return err({ reason: 'NoSubmissionsAvailable' as const });

  return ok({ previewUuid: claimed.previewUuid });
}

export async function getPulledCustomFieldSubmission(user: SessionUserRow) {
  const existing = await selectClaimedCustomFieldPictureForScreener(user.id);
  return ok(existing ? { previewUuid: existing.previewUuid } : null);
}

export async function getSubmissionQueueCounts(user: SessionUserRow) {
  const [counts, awaitingSecondOpinion, availableForScreener, customFields] =
    await Promise.all([
      selectSubmissionQueueCounts(),
      selectAwaitingSecondOpinionCount(),
      selectAvailableForScreenerCount(user.id),
      selectCustomFieldQueueCount(),
    ]);

  return ok({
    ...counts,
    awaitingSecondOpinion,
    availableForScreener,
    customFields,
  });
}

const SCREENER_VOTES_LIMIT = 10;

export async function getScreenerVotes(user: SessionUserRow) {
  return ok(await selectScreenerVotes(user.id, SCREENER_VOTES_LIMIT));
}
