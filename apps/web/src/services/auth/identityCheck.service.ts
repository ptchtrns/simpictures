import 'server-only';

import type { AuthenticationResponseJSON } from '@simplewebauthn/server';
import { ok, err } from '@/lib/utils/result';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  selectSessionVerifiedAt,
  updateSessionVerified,
} from '@/db/queries/sessions';
import { selectUserHasPasskeys } from '@/db/queries/twoFactor';
import {
  endAuthChallenge,
  getAuthChallenge,
  startAuthChallenge,
} from '@/services/auth/authChallenge.service';
import {
  generatePasskeyAssertionOptions,
  verifyPasskeyAssertion,
  verifyRecoveryCode,
} from '@/services/auth/twoFactor.service';
import {
  addEvent,
  hasTooManyAttempts,
} from '@/services/securityEvents.service';

type RequestInfo = { ip: string; location: string };

// How long one check covers further sensitive actions of the session.
const VERIFIED_FOR_MS = 10 * 60 * 1000;

/*
 * Sensitive actions need a passkey or recovery code check of the session
 * within the last minutes. Accounts without passkeys have nothing to check,
 * so their sessions always pass. Roles that need two-factor are refused to
 * them before this, see authPredicates.
 */
export async function sessionNeedsIdentityCheck(
  user: SessionUserRow,
): Promise<boolean> {
  if (!(await selectUserHasPasskeys(user.id))) return false;

  const verifiedAt = await selectSessionVerifiedAt(user.publicSessionUuid);
  return (
    !verifiedAt || Date.now() - new Date(verifiedAt).getTime() > VERIFIED_FOR_MS
  );
}

export async function createIdentityCheckOptions(user: SessionUserRow) {
  if (!(await selectUserHasPasskeys(user.id)))
    return err({ reason: 'TwoFactorOff' as const });

  const [error, options] = await generatePasskeyAssertionOptions(user.id);
  if (error) return err(error);

  await startAuthChallenge('identity_check', {
    userId: user.id,
    data: null,
    webauthnChallenge: options.challenge,
  });
  return ok(options);
}

/* Marks the session as verified after a passkey or recovery code. */
export async function verifyIdentity(
  user: SessionUserRow,
  input: { response: AuthenticationResponseJSON } | { recoveryCode: string },
  { ip, location }: RequestInfo,
) {
  const blocked = await hasTooManyAttempts({
    userId: user.id,
    ip,
    types: ['identity_check'],
    limit: 10,
    hours: 2,
  });
  if (blocked) {
    const supportUuid = await addEvent(
      {
        type: 'identity_check',
        successful: false,
        userId: user.id,
        ip,
        location,
        resultCode: 'rate_limited',
      },
      true,
    );
    return err({ reason: 'RateLimited' as const, supportUuid });
  }

  // Passkeys answer the challenge of createIdentityCheckOptions, recovery
  // codes stand on their own
  const challenge = await getAuthChallenge('identity_check');
  const ownChallenge =
    challenge?.userId === user.id
      ? { id: challenge.id, userId: user.id }
      : null;

  let result;
  if ('recoveryCode' in input) {
    result = await verifyRecoveryCode(user.id, input.recoveryCode);
  } else {
    if (!ownChallenge) return err({ reason: 'Expired' as const });
    result = await verifyPasskeyAssertion(ownChallenge, input.response);
  }

  const [error] = result;
  if (error) {
    if (error.reason === 'Config') return err({ reason: 'Config' as const });
    await addEvent({
      type: 'identity_check',
      successful: false,
      userId: user.id,
      ip,
      location,
      resultCode: 'invalid_two_factor',
    });
    return err({ reason: 'Invalid' as const });
  }

  if (ownChallenge) await endAuthChallenge('identity_check', ownChallenge.id);
  await updateSessionVerified(user.publicSessionUuid);

  await addEvent({
    type: 'identity_check',
    successful: true,
    userId: user.id,
    ip,
    location,
    resultCode: 'verified',
  });
  return ok(undefined);
}
