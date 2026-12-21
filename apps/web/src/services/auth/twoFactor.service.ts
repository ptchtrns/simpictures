import 'server-only';

import {
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
  type AuthenticationResponseJSON,
} from '@simplewebauthn/server';
import { ok, err } from '@/lib/utils/result';
import { getRelyingParty } from '@/lib/webauthn';
import { recoveryCodeHasher } from '@/lib/utils/recoveryCodes';
import {
  consumeRecoveryCode,
  selectPasskeyByCredentialId,
  selectPasskeyCredentialsForUser,
  updatePasskeyUsed,
} from '@/db/queries/twoFactor';
import {
  takeAuthChallengeWebauthn,
  updateAuthChallengeWebauthn,
} from '@/db/queries/authChallenges';

type TwoFactorChallenge = { id: number; userId: number };

/* Options asking for any of the user's passkeys, the caller stores them. */
export async function generatePasskeyAssertionOptions(userId: number) {
  const [rpError, rp] = getRelyingParty();
  if (rpError) return err({ reason: 'Config' as const });

  const credentials = await selectPasskeyCredentialsForUser(userId);
  const options = await generateAuthenticationOptions({
    rpID: rp.rpID,
    allowCredentials: credentials.map((credential) => ({
      id: credential.credentialId,
      transports: credential.transports ?? undefined,
    })),
    userVerification: 'preferred',
  });
  return ok(options);
}

export async function createPasskeyAssertionOptions(
  challenge: TwoFactorChallenge,
) {
  const [error, options] = await generatePasskeyAssertionOptions(
    challenge.userId,
  );
  if (error) return err(error);

  await updateAuthChallengeWebauthn(challenge.id, options.challenge);
  return ok(options);
}

/* Checks a passkey assertion or a recovery code against the challenge's user. */
export async function verifySecondFactor(
  challenge: TwoFactorChallenge,
  input: { response: AuthenticationResponseJSON } | { recoveryCode: string },
) {
  return 'recoveryCode' in input
    ? verifyRecoveryCode(challenge.userId, input.recoveryCode)
    : verifyPasskeyAssertion(challenge, input.response);
}

/* Uses up one of the user's recovery codes. */
export async function verifyRecoveryCode(userId: number, recoveryCode: string) {
  const [hasherError, hash] = recoveryCodeHasher();
  if (hasherError) return err({ reason: 'Config' as const });

  const used = await consumeRecoveryCode(userId, hash(recoveryCode));
  return used ? ok(undefined) : err({ reason: 'Invalid' as const });
}

/* Checks an assertion against the WebAuthn challenge stored on the row. */
export async function verifyPasskeyAssertion(
  challenge: TwoFactorChallenge,
  response: AuthenticationResponseJSON,
) {
  const [rpError, rp] = getRelyingParty();
  if (rpError) return err({ reason: 'Config' as const });

  const expectedChallenge = await takeAuthChallengeWebauthn(challenge.id);
  if (!expectedChallenge) return err({ reason: 'Invalid' as const });

  const passkey = await selectPasskeyByCredentialId(
    challenge.userId,
    response.id,
  );
  if (!passkey) return err({ reason: 'Invalid' as const });

  try {
    const { verified, authenticationInfo } = await verifyAuthenticationResponse(
      {
        response,
        expectedChallenge,
        expectedOrigin: rp.origin,
        expectedRPID: rp.rpID,
        credential: {
          id: passkey.credentialId,
          publicKey: Buffer.from(passkey.publicKey, 'base64url'),
          counter: passkey.counter,
          transports: passkey.transports ?? undefined,
        },
        requireUserVerification: false,
      },
    );
    if (!verified) return err({ reason: 'Invalid' as const });

    await updatePasskeyUsed(passkey.id, authenticationInfo.newCounter);
    return ok(undefined);
  } catch {
    // Malformed responses, wrong origin, counter regression and so on
    return err({ reason: 'Invalid' as const });
  }
}
