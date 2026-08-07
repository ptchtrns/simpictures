import 'server-only';

import type {
  AuditAction,
  AuditMetadata,
  AuditTargetType,
} from '@simpictures/shared';
import { insertAuditLog } from '@/db/queries/auditLog';

type AuditEntry = {
  action: AuditAction;
  targetType: AuditTargetType;
  targetId: string | number | null;
  /** Omit for platform-side actions (lambda callbacks, automated screening). */
  actorId?: number | null;
  metadata?: AuditMetadata;
};

/**
 * Records a moderation- or account-relevant action in `audit_log`. Never
 * throws: an unwritable audit row must not fail the action it describes.
 */
const auditLogger = async ({
  action,
  targetType,
  targetId,
  actorId,
  metadata,
}: AuditEntry) => {
  try {
    await insertAuditLog({
      actorId: actorId ?? null,
      action,
      targetType,
      targetId,
      metadata: metadata ?? null,
    });
  } catch (error) {
    console.error(`Failed to write audit log entry "${action}":`, error);
  }
};

export default auditLogger;
