import { db } from '../src/db/index';
import { pictures, highlightVotes } from '../src/db/schema';
import { eq, sql } from 'drizzle-orm';

async function main() {
  const isModerator = true;
  const userId = 1;
  const rows = await db
    .select({
      id: pictures.id,
      commentCount: sql<number>`1`,
      highlightVotesFor: isModerator
        ? sql<number>`(
            SELECT COUNT(*) FROM ${highlightVotes}
            WHERE ${highlightVotes.pictureId} = ${pictures.id}
            AND ${highlightVotes.vote} = 'for'
          )`
        : sql<number>`0`,
      highlightVotesAgainst: isModerator
        ? sql<number>`(
            SELECT COUNT(*) FROM ${highlightVotes}
            WHERE ${highlightVotes.pictureId} = ${pictures.id}
            AND ${highlightVotes.vote} = 'against'
          )`
        : sql<number>`0`,
      currentModeratorHighlightVote: isModerator
        ? sql<'for' | 'against' | null>`(
            SELECT ${highlightVotes.vote} FROM ${highlightVotes}
            WHERE ${highlightVotes.pictureId} = ${pictures.id}
            AND ${highlightVotes.userId} = ${userId ?? null}
            LIMIT 1
          )`
        : sql<null>`NULL`,
    })
    .from(pictures)
    .where(eq(pictures.id, 22));
  console.log(JSON.stringify(rows, null, 2));
  process.exit(0);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
