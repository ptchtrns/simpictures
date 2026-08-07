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
