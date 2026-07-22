import 'server-only';

import discordLogger from '@/services/discordLogger.service';
import { ok, err } from '@/lib/utils/result';
import type SessionUser from '@/types/SessionUser';
import {
  selectPictureById,
  selectPictureIsHighlighted,
} from '@/db/queries/pictures';
import {
  selectHighlightVoteByUser,
  insertHighlightVote,
} from '@/db/queries/highlightVotes';

export async function castHighlightVote(
  id: number,
  user: SessionUser,
  vote: 'for' | 'against',
  message: string | null,
) {
  const info = await selectPictureById(id);
  if (!info) return err({ reason: 'PictureNotFound' as const });

  if (await selectPictureIsHighlighted(id)) {
    return err({ reason: 'AlreadyHighlighted' as const });
  }

  if (await selectHighlightVoteByUser(id, user.id)) {
    return err({ reason: 'AlreadyVoted' as const });
  }

  await insertHighlightVote(id, user.id, vote, message);

  await discordLogger(
    'Highlight vote cast',
    `Submission #${id} voted "${vote}" by ${user.username}`,
  );

  return ok(undefined);
}
