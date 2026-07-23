import 'server-only';

import { and, count, eq } from 'drizzle-orm';

import { db } from '../index';
import { highlightVoteEnum, highlightVotes, pictures } from '../schema';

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

export async function selectHighlightVoteForCount(
  pictureId: number,
): Promise<number> {
  const result = await db
    .select({ count: count() })
    .from(highlightVotes)
    .where(
      and(
        eq(highlightVotes.pictureId, pictureId),
        eq(highlightVotes.vote, 'for'),
      ),
    );
  return result[0]?.count ?? 0;
}

export async function insertHighlightVote(
  pictureId: number,
  userId: number,
  vote: (typeof highlightVoteEnum.enumValues)[number],
  message: string | null,
): Promise<void> {
  await db.transaction(async (tx) => {
    await tx
      .insert(highlightVotes)
      .values({ pictureId, userId, vote, message });
    await tx
      .update(pictures)
      .set({ highlightStatus: 'submitted' })
      .where(eq(pictures.id, pictureId));
  });
}
