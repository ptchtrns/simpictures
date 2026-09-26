import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsActive } from '@/lib/utils/authPredicates';
import { randomBytes } from 'crypto';
import { selectUserConnectionExists } from '@/db/queries/userConnections';
import { getConfig, getIntegration } from '@/lib/config';

export async function GET(req: NextRequest) {
  const [configError, config] = getConfig();
  if (configError)
    return NextResponse.redirect(new URL('/auth/sign-in', req.url));

  const [integrationError, patreon] = getIntegration('patreon');
  if (integrationError)
    return NextResponse.redirect(
      new URL('/auth/connect/patreon/error?reason=config_error', req.url),
    );

  const user = await getSessionUser();
  if (!user || !sessionUserIsActive(user))
    return NextResponse.redirect(new URL('/auth/sign-in', req.url));

  const existing = await selectUserConnectionExists(user.id, 'patreon');
  if (existing)
    return NextResponse.redirect(
      new URL('/auth/connect/patreon/already-connected', req.url),
    );

  // Generate cryptographically secure state token (256 bits of entropy)
  const state = randomBytes(32).toString('hex');

  // Validated and deleted in the callback to prevent replay attacks.
  const cookieStore = await cookies();
  cookieStore.set('patreon_oauth_state', state, {
    httpOnly: true,
    secure: process.env.APP_ENV === 'production',
    sameSite: 'lax', // lax required: cookie must arrive on the cross-site redirect back from Patreon
    maxAge: 600, // 10 minutes
    path: '/',
  });

  const params = new URLSearchParams({
    client_id: patreon.NEXT_PUBLIC_PATREON_CLIENT_ID,
    redirect_uri: `${config.NEXT_PUBLIC_BASE_URL}/auth/connect/patreon`,
    response_type: 'code',
    scope: 'identity identity.memberships',
    state,
  });

  return NextResponse.redirect(
    `https://www.patreon.com/oauth2/authorize?${params}`,
  );
}
