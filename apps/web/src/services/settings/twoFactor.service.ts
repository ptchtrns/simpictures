import 'server-only';

import bcrypt from 'bcryptjs';
import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  type RegistrationResponseJSON,
} from '@simplewebauthn/server';
import { ok, err } from '@/lib/utils/result';
import { getRelyingParty } from '@/lib/webauthn';
import {
  generateRecoveryCodes,
  recoveryCodeHasher,
} from '@/lib/utils/recoveryCodes';
import type { SessionUserRow } from '@/db/queries/sessions';
import { selectUserPasswordById } from '@/db/queries/users';
import { takeAuthChallengeWebauthn } from '@/db/queries/authChallenges';
import {
  deletePasskey,
  insertPasskey,
  selectPasskeyCredentialsForUser,
  selectUserHasPasskeys,
  updateRecoveryCodes,
} from '@/db/queries/twoFactor';
import {
  endAuthChallenge,
  getAuthChallenge,
  startAuthChallenge,
} from '@/services/auth/authChallenge.service';
import {
  addEvent,
  hasTooManyAttempts,
} from '@/services/securityEvents.service';
import { sendTwoFactorChangeEmail } from '@/services/email.service';
import { sessionNeedsIdentityCheck } from '@/services/auth/identityCheck.service';

type RequestInfo = { ip: string; location: string };

/*
 * Two-factor changes need a recent passkey check when the account has
 * passkeys, otherwise the password again, so a stolen session cannot add its
 * own passkey and lock the owner out. Accounts without either (created with
 * Google) have nothing to ask for.
 */
export async function confirmTwoFactorChange(
  user: SessionUserRow,
  password: unknown,
  { ip, location }: RequestInfo,
) {
  if (await selectUserHasPasskeys(user.id)) {
    return (await sessionNeedsIdentityCheck(user))
      ? err({ reason: 'IdentityCheckRequired' as const })
      : ok(undefined);
  }

  const hash = await selectUserPasswordById(user.id);
  if (!hash) return ok(undefined);

  const blocked = await hasTooManyAttempts({
    userId: user.id,
    ip,
    types: ['two_factor_change'],
    limit: 10,
    hours: 2,
  });
  if (blocked) {
    const supportUuid = await addEvent(
      {
        type: 'two_factor_change',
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

  if (
    typeof password !== 'string' ||
    password.length > 100 ||
    !(await bcrypt.compare(password, hash))
  ) {
    await addEvent({
      type: 'two_factor_change',
      successful: false,
      userId: user.id,
      ip,
      location,
      resultCode: 'invalid_password',
    });
    return err({ reason: 'IncorrectPassword' as const });
  }

  return ok(undefined);
}

export async function createPasskeyRegistrationOptions(user: SessionUserRow) {
  const [rpError, rp] = getRelyingParty();
  if (rpError) return err({ reason: 'Config' as const });

  const existing = await selectPasskeyCredentialsForUser(user.id);
  const options = await generateRegistrationOptions({
    rpName: rp.rpName,
    rpID: rp.rpID,
    userName: user.username,
    // Stable handle, so an authenticator replaces its old passkey for us
    userID: new TextEncoder().encode(String(user.id)),
    attestationType: 'none',
    excludeCredentials: existing.map((credential) => ({
      id: credential.credentialId,
      transports: credential.transports ?? undefined,
    })),
    authenticatorSelection: {
      residentKey: 'preferred',
      userVerification: 'preferred',
    },
  });

  await startAuthChallenge('passkey_registration', {
    userId: user.id,
    data: null,
    webauthnChallenge: options.challenge,
  });
  return ok(options);
}

/* Returns the recovery codes when this is the user's first passkey. */
export async function registerPasskey(
  user: SessionUserRow,
  response: RegistrationResponseJSON,
  name: string,
  requestInfo: RequestInfo,
) {
  const [rpError, rp] = getRelyingParty();
  const [hasherError, hash] = recoveryCodeHasher();
  if (rpError || hasherError) return err({ reason: 'Config' as const });

  const challenge = await getAuthChallenge('passkey_registration');
  if (!challenge || challenge.userId !== user.id)
    return err({ reason: 'Expired' as const });

  const expectedChallenge = await takeAuthChallengeWebauthn(challenge.id);
  if (!expectedChallenge) return err({ reason: 'Expired' as const });

  let verification;
  try {
    verification = await verifyRegistrationResponse({
      response,
      expectedChallenge,
      expectedOrigin: rp.origin,
      expectedRPID: rp.rpID,
      requireUserVerification: false,
    });
  } catch {
    return err({ reason: 'Invalid' as const });
  }
  if (!verification.verified) return err({ reason: 'Invalid' as const });

  const { credential } = verification.registrationInfo;
  const recoveryCodes = generateRecoveryCodes();

  let first: boolean;
  try {
    ({ first } = await insertPasskey(
      {
        userId: user.id,
        name,
        credentialId: credential.id,
        publicKey: Buffer.from(credential.publicKey).toString('base64url'),
        counter: credential.counter,
        transports: credential.transports ?? null,
      },
      recoveryCodes.map(hash),
    ));
  } catch (error) {
    const code =
      (error as { code?: string })?.code ??
      (error as { cause?: { code?: string } })?.cause?.code;
    if (code === '23505') return err({ reason: 'AlreadyRegistered' as const });
    throw error;
  }

  await endAuthChallenge('passkey_registration', challenge.id);

  await addEvent({
    type: 'two_factor_change',
    successful: true,
    userId: user.id,
    ...requestInfo,
    resultCode: 'passkey_added',
  });

  await sendTwoFactorChangeEmail({
    recipientEmail: user.email,
    recipientUsername: user.username,
    change: 'added',
    passkeyName: name,
    twoFactorOff: false,
  });

  return ok({ recoveryCodes: first ? recoveryCodes : null });
}

export async function removePasskey(
  user: SessionUserRow,
  id: number,
  requestInfo: RequestInfo,
) {
  const removed = await deletePasskey(id, user.id);
  if (!removed) return err({ reason: 'NotFound' as const });

  await addEvent({
    type: 'two_factor_change',
    successful: true,
    userId: user.id,
    ...requestInfo,
    resultCode: 'passkey_removed',
  });

  await sendTwoFactorChangeEmail({
    recipientEmail: user.email,
    recipientUsername: user.username,
    change: 'removed',
    passkeyName: removed.name,
    twoFactorOff: removed.twoFactorOff,
  });
  return ok(undefined);
}

/* Replaces all recovery codes, the old ones stop working. */
export async function regenerateRecoveryCodes(
  user: SessionUserRow,
  requestInfo: RequestInfo,
) {
  const [hasherError, hash] = recoveryCodeHasher();
  if (hasherError) return err({ reason: 'Config' as const });

  if (!(await selectUserHasPasskeys(user.id)))
    return err({ reason: 'TwoFactorOff' as const });

  const recoveryCodes = generateRecoveryCodes();
  await updateRecoveryCodes(user.id, recoveryCodes.map(hash));

  await addEvent({
    type: 'two_factor_change',
    successful: true,
    userId: user.id,
    ...requestInfo,
    resultCode: 'recovery_codes_generated',
  });
  return ok({ recoveryCodes });
}
