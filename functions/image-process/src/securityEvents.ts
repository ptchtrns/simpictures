import pool from './db';
import { createHash, randomUUID } from 'node:crypto';

type SecurityEventInput = {
  type: 'nsfw_detected';
  successful: boolean;
  ip: string;
  location: string;
  platform?: string;
  userId?: number;
  identifier?: string;
  resultCode: 'validation_failed';
};

const getIdentifierHash = (identifier: string) => {
  const normalized = identifier.trim().toLowerCase();
  const pepper = process.env.IDENTIFIER_PEPPER ?? '';
  return createHash('sha256')
    .update(pepper + normalized)
    .digest('hex');
};

export async function addEvent(
  event: SecurityEventInput,
  createSupportRef: boolean = false,
): Promise<string | null> {
  let supportUuid: string | null = null;

  if (createSupportRef) {
    supportUuid = randomUUID();
  }

  await pool.query(
    `
    INSERT INTO security_events
    (type, successful, ip, location, platform, user_id, identifier_hash, result_code, support_uuid)
    VALUES
    ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    `,
    [
      event.type,
      event.successful,
      event.ip,
      event.location,
      event.platform ?? null,
      event.userId ?? null,
      event.identifier ? getIdentifierHash(event.identifier) : null,
      event.resultCode,
      supportUuid,
    ],
  );

  return supportUuid;
}
