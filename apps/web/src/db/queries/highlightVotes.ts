import 'server-only';

import { and, eq } from 'drizzle-orm';

import { db } from '../index';
import { highlightVoteEnum, highlightVotes } from '../schema';

export async function selectHighlightVoteByUser(
  pictureId: number,
  userId: number,
): Promise<boolean> {
  const result = await db
    .select({ id: highlightVotes.id })
    .from(highlightVotes)
    .where(
      and(
        eq(highlightVotes.pictureId, pictureId),
        eq(highlightVotes.userId, userId),
      ),
    )
    .limit(1);
  return result.length > 0;
}

export async function insertHighlightVote(
  pictureId: number,
  userId: number,
  vote: (typeof highlightVoteEnum.enumValues)[number],
  message: string | null,
): Promise<void> {
  await db.insert(highlightVotes).values({ pictureId, userId, vote, message });
}
