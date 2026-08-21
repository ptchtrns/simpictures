import 'server-only';

import { and, eq, sql } from 'drizzle-orm';

import { db } from '../index';
import { blocklist } from '../schema';

export async function selectBlocklistExists(
  type: string,
  value: string,
): Promise<boolean> {
  const result = await db
    .select({ id: blocklist.id })
    .from(blocklist)
    .where(
      and(
        eq(blocklist.type, type),
        sql`LOWER(${blocklist.value}) = LOWER(${value})`,
      ),
    )
    .limit(1);
  return result.length > 0;
}

export type BlocklistEntry = {
  type: string;
  value: string;
  note?: string | null;
};

/*
 * Adds the entries the blocklist does not already hold, and reports how many
 * were new. There is no unique index on (type, value), so the duplicate check
 * lives here and matches selectBlocklistExists in being case-insensitive.
 */
export async function insertBlocklistEntries(
  entries: BlocklistEntry[],
): Promise<number> {
  if (entries.length === 0) return 0;

  return db.transaction(async (tx) => {
    let added = 0;

    for (const entry of entries) {
      const existing = await tx
        .select({ id: blocklist.id })
        .from(blocklist)
        .where(
          and(
            eq(blocklist.type, entry.type),
            sql`LOWER(${blocklist.value}) = LOWER(${entry.value})`,
          ),
        )
        .limit(1);
      if (existing.length > 0) continue;

      await tx.insert(blocklist).values({
        type: entry.type,
        value: entry.value,
        note: entry.note ?? null,
      });
      added += 1;
    }

    return added;
  });
}
