import 'server-only';
import pgConnect from '../db/pgConnect';
import { createHash, randomUUID } from 'node:crypto';

type SecurityEventInput = {
  type:
    | 'sign_in'
    | 'sign_up'
    | 'password_reset_request'
    | 'set_password'
    | 'nsfw_detected'
    | 'sign_out'
    | 'send_reset_link'
    | 'sign_out_all'
    | 'newsletter_preference_update';
  successful: boolean;
  ip: string;
  location: string;
  platform?: string;
  userId?: number;
  identifier?: string;
  resultCode:
    | 'user_not_found'
    | 'invalid_password'
    | 'validation_failed'
    | 'signed_in'
    | 'sent'
    | 'banned'
    | 'rate_limited'
    | 'invalid_username'
    | 'invalid_email'
    | 'signed_up'
    | 'signed_out'
    | 'password_set'
    | 'subscribed'
    | 'unsubscribed';
};

const getIdentifierHash = (identifier: string) => {
  const normalized = identifier.trim().toLowerCase();
  const pepper = process.env.IDENTIFIER_PEPPER || '';
  return createHash('sha256')
    .update(pepper + normalized)
    .digest('hex');
};

export const addEvent = async (
  event: SecurityEventInput,
  createSupportRef: boolean = false,
): Promise<string | null> => {
  const client = await pgConnect();
  let supportUuid: string | null = null;

  if (createSupportRef) {
    supportUuid = randomUUID();
  }

  await client.query(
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
      event.platform,
      event.userId ?? null,
      event.identifier ? getIdentifierHash(event.identifier) : null,
      event.resultCode,
      supportUuid,
    ],
  );

  return supportUuid;
};

export const hasTooManyAttempts = async ({
  userId,
  ip,
  identifier,
  limit = 10,
  hours = 2,
}: {
  userId?: number;
  ip?: string;
  identifier?: string;
  limit?: number;
  hours?: number;
}): Promise<boolean> => {
  if (!userId && !ip && !identifier) {
    throw new Error(
      'At least one of userId, ip, or identifier must be provided',
    );
  }

  const client = await pgConnect();
  const conditions: string[] = [];
  const params = [];
  let paramIndex = 1;

  if (userId) {
    conditions.push(`user_id = $${paramIndex++}`);
    params.push(userId);
  }
  if (ip) {
    conditions.push(`ip = $${paramIndex++}`);
    params.push(ip);
  }
  if (identifier) {
    conditions.push(`identifier_hash = $${paramIndex++}`);
    params.push(getIdentifierHash(identifier));
  }

  const timeParam = paramIndex++;
  params.push(hours);

  const query = `
    SELECT COUNT(*) AS attempts
    FROM security_events
    WHERE (${conditions.join(' OR ')})
      AND created_at >= NOW() - ($${timeParam} * INTERVAL '1 hour')
  `;

  const result = await client.query(query, params);
  const count = parseInt(result.rows[0]?.attempts ?? '0', 10);

  return count >= limit;
};
