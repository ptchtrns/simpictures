import 'server-only';

import {
  insertSecurityEvent,
  selectSecurityEventCountExceeds,
} from '@/db/queries/security';
import { UNKNOWN_IP } from '@/lib/utils/requestInfo';

export type SecurityEventType =
  | 'sign_in'
  | 'sign_up'
  | 'password_reset_request'
  | 'password_reset'
  | 'password_change'
  | 'set_password'
  | 'nsfw_detected'
  | 'sign_out'
  | 'send_reset_link'
  | 'sign_out_all'
  | 'newsletter_preference_update'
  | 'gdpr_export_trigger'
  | 'gdpr_download'
  | 'image_upload'
  | 'two_factor'
  | 'two_factor_change'
  | 'identity_check'
  | 'connection';

type SecurityEventInput = {
  type: SecurityEventType;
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
    | 'unsubscribed'
    | 'nsfw_detected'
    | 'image_processing_failed'
    | 'triggered'
    | 'request_not_found'
    | 'not_ready'
    | 'expired'
    | 'already_downloaded'
    | 'downloaded'
    | 'uploaded'
    | 'forbidden'
    | 'two_factor_required'
    | 'invalid_two_factor'
    | 'passkey_added'
    | 'passkey_removed'
    | 'recovery_codes_generated'
    | 'verified'
    | 'connected';
};

import { randomUUID } from 'node:crypto';

export const addEvent = async (
  event: SecurityEventInput,
  createSupportRef: boolean = false,
): Promise<string | null> => {
  let supportUuid: string | null = null;

  if (createSupportRef) {
    supportUuid = randomUUID();
  }

  await insertSecurityEvent({ ...event, supportUuid });

  return supportUuid;
};

export const hasTooManyAttempts = async ({
  userId,
  ip,
  identifier,
  types,
  limit = 10,
  hours = 2,
  includeSuccessful = false,
}: {
  userId?: number;
  ip?: string;
  identifier?: string;
  /** The flows whose failures count towards this limit. */
  types: SecurityEventType[];
  limit?: number;
  hours?: number;
  /**
   * Count successful events too — for flows where the success itself is the
   * cost being limited (e.g. each reset link sent is an email).
   */
  includeSuccessful?: boolean;
}): Promise<boolean> => {
  if (!userId && !ip && !identifier) {
    throw new Error(
      'At least one of userId, ip, or identifier must be provided',
    );
  }

  const bucketIp = ip === UNKNOWN_IP ? undefined : ip;

  if (!userId && !bucketIp && !identifier) return false;

  return selectSecurityEventCountExceeds({
    userId,
    ip: bucketIp,
    identifier,
    types,
    limit,
    hours,
    includeSuccessful,
  });
};
