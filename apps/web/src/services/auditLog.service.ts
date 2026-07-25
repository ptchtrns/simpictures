import 'server-only';

import { ok } from '@/lib/utils/result';
import { selectAuditLog } from '@/db/queries/auditLog';

const PAGE_SIZE = 50;

export async function getAuditLog({
  cursor,
  action,
  actorUsername,
  targetType,
}: {
  cursor?: number;
  action?: string;
  actorUsername?: string;
  targetType?: string;
}) {
  const rows = await selectAuditLog({
    limit: PAGE_SIZE + 1,
    cursor,
    action,
    actorUsername,
    targetType,
  });

  const more = rows.length > PAGE_SIZE;
  if (more) rows.pop();
  const lastRow = rows[rows.length - 1];

  return ok({ rows, cursor: lastRow?.id, more });
}
