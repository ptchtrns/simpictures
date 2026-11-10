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
  type ScreenerVoteRow,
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

const SCREENER_VOTES_PAGE_SIZE = 18;

export type ScreenerVotesPage = {
  data: ScreenerVoteRow[];
  cursor?: number;
  more: boolean;
};

/** A page of the screener's votes, in the same shape as the votes API response. */
export async function getScreenerVotesPage(
  user: SessionUserRow,
  cursor?: number,
): Promise<ScreenerVotesPage> {
  const rows = await selectScreenerVotes(user.id, {
    limit: SCREENER_VOTES_PAGE_SIZE + 1,
    cursor,
  });
  const more = rows.length > SCREENER_VOTES_PAGE_SIZE;
  if (more) rows.pop();
  return { data: rows, cursor: rows.at(-1)?.id, more };
}
