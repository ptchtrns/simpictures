import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { USER_ROLE } from '@simpictures/shared';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsActive } from '@/lib/utils/authPredicates';
import { fetchGoogleIdentity } from '@/services/auth/google.service';
import { completeSignIn } from '@/services/auth/signIn.service';
import { checkEmailEligibility } from '@/services/auth/signUp.service';
import { startAuthChallenge } from '@/services/auth/authChallenge.service';
import { addEvent } from '@/services/securityEvents.service';
import { isKillSwitchOn } from '@/lib/killSwitches';
import { requestInfo } from '@/lib/utils/requestInfo';
import { upsertUserConnection } from '@/db/queries/userConnections';
import { selectUserByConnection } from '@/db/queries/users';

const paramsSchema = z.object({
  code: z.string().min(1).max(1024),
  state: z.string().min(64).max(64), // hex-encoded 32 bytes = 64 chars
});

const cookieSchema = z.object({
  state: z.string(),
  intent: z.enum(['sign_in', 'connect']),
  platform: z.string().max(500),
});

function errorRedirect(req: NextRequest, reason: string) {
  const url = new URL('/auth/connect/google/error', req.url);
  url.searchParams.set('reason', reason);
  return NextResponse.redirect(url);
}

function isUniqueViolation(error: unknown) {
  const cause = (error as { cause?: { code?: string } })?.cause;
  return (
    (error as { code?: string })?.code === '23505' || cause?.code === '23505'
  );
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  if (searchParams.get('error')) return errorRedirect(req, 'denied');

  const parsed = paramsSchema.safeParse({
    code: searchParams.get('code') ?? undefined,
    state: searchParams.get('state') ?? undefined,
  });
  if (!parsed.success) return errorRedirect(req, 'invalid_params');

  // Read and immediately delete the stored OAuth state cookie to prevent replay
  const cookieStore = await cookies();
  const rawCookie = cookieStore.get('google_oauth_state')?.value;
  cookieStore.delete('google_oauth_state');
  if (!rawCookie) return errorRedirect(req, 'missing_state');

  let stored: z.infer<typeof cookieSchema>;
  try {
    stored = cookieSchema.parse(JSON.parse(rawCookie));
  } catch {
    return errorRedirect(req, 'malformed_state');
  }

  if (parsed.data.state !== stored.state)
    return errorRedirect(req, 'state_mismatch');

  const { intent, platform } = stored;
  const { ip, location } = requestInfo(req.headers);
  const user = await getSessionUser();

  try {
    const [identityError, identity] = await fetchGoogleIdentity(
      parsed.data.code,
    );
    if (identityError) {
      switch (identityError.reason) {
        case 'Config':
          return errorRedirect(req, 'config_error');
        case 'TokenExchange':
          return errorRedirect(req, 'token_exchange_failed');
        case 'UserFetch':
          return errorRedirect(req, 'user_fetch_failed');
        case 'EmailUnverified':
          return errorRedirect(req, 'email_unverified');
      }
    }

    if (intent === 'connect') {
      if (!user || !sessionUserIsActive(user))
        return NextResponse.redirect(new URL('/auth/sign-in', req.url));

      try {
        await upsertUserConnection(
          user.id,
          'google',
          identity.id,
          identity.email,
        );
      } catch (error) {
        if (isUniqueViolation(error))
          return errorRedirect(req, 'connected_elsewhere');
        throw error;
      }

      await addEvent({
        type: 'connection',
        successful: true,
        userId: user.id,
        ip,
        location,
        platform,
        identifier: identity.email,
        resultCode: 'connected',
      });
      return NextResponse.redirect(new URL('/settings/account', req.url));
    }

    if (user) return NextResponse.redirect(new URL('/member', req.url));

    const connectedUser = await selectUserByConnection('google', identity.id);

    if (connectedUser) {
      if (await isKillSwitchOn('sign_in_temporarily_disabled'))
        return errorRedirect(req, 'temporarily_disabled');

      if (connectedUser.roles.some((role) => role.name === USER_ROLE.BANNED)) {
        await addEvent({
          type: 'sign_in',
          successful: false,
          userId: connectedUser.id,
          ip,
          location,
          platform,
          identifier: identity.email,
          resultCode: 'banned',
        });
        return errorRedirect(req, 'banned');
      }

      const outcome = await completeSignIn(
        connectedUser.id,
        platform,
        'google',
      );
      await addEvent({
        type: 'sign_in',
        successful: true,
        userId: connectedUser.id,
        ip,
        location,
        platform,
        identifier: identity.email,
        resultCode: outcome,
      });
      return NextResponse.redirect(
        new URL(
          outcome === 'two_factor_required' ? '/auth/two-factor' : '/member',
          req.url,
        ),
      );
    }

    // No account has this Google account yet, so this is a sign-up.
    if (await isKillSwitchOn('sign_up_temporarily_disabled'))
      return errorRedirect(req, 'temporarily_disabled');

    const [eligibilityError] = await checkEmailEligibility(identity.email);
    if (eligibilityError) {
      await addEvent({
        type: 'sign_up',
        successful: false,
        ip,
        location,
        platform,
        identifier: identity.email,
        resultCode: 'invalid_email',
      });
      return errorRedirect(req, 'email_unavailable');
    }

    // The account is created only after the user confirms the e-mail shown,
    // so picking the wrong Google account creates nothing.
    await startAuthChallenge('google_sign_up', {
      userId: null,
      data: { googleId: identity.id, email: identity.email, platform },
    });
    return NextResponse.redirect(new URL('/auth/sign-up/google', req.url));
  } catch {
    return errorRedirect(req, 'unexpected_error');
  }
}
