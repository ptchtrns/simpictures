import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { randomBytes } from 'crypto';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsActive } from '@/lib/utils/authPredicates';
import { selectUserConnectionExists } from '@/db/queries/userConnections';
import { getConfig, getIntegration } from '@/lib/config';
import { GOOGLE_REDIRECT_PATH } from '@/services/auth/google.service';

/*
 * Must match the intents handled in ../route.ts. sign_in also signs up a
 * Google account no one has connected.
 */
const INTENTS = new Set(['sign_in', 'connect']);

function errorRedirect(req: NextRequest, reason: string) {
  const url = new URL('/auth/connect/google/error', req.url);
  url.searchParams.set('reason', reason);
  return NextResponse.redirect(url);
}

export async function GET(req: NextRequest) {
  const [configError, config] = getConfig();
  const [integrationError, google] = getIntegration('google');
  if (configError || integrationError)
    return errorRedirect(req, 'config_error');

  const { searchParams } = req.nextUrl;
  const intent = searchParams.get('intent') ?? '';
  if (!INTENTS.has(intent)) return errorRedirect(req, 'invalid_params');

  const user = await getSessionUser();
  if (intent === 'connect') {
    if (!user || !sessionUserIsActive(user))
      return NextResponse.redirect(new URL('/auth/sign-in', req.url));
    if (await selectUserConnectionExists(user.id, 'google'))
      return errorRedirect(req, 'already_connected');
  } else if (user) {
    return NextResponse.redirect(new URL('/member', req.url));
  }

  // Sent by the client like on password sign-in, limited like signInSchema.
  const platform = (searchParams.get('platform') ?? 'Unknown').slice(0, 500);

  // Generate cryptographically secure state token (256 bits of entropy)
  const state = randomBytes(32).toString('hex');

  // Validated and deleted in the callback to prevent replay attacks.
  const cookieStore = await cookies();
  cookieStore.set(
    'google_oauth_state',
    JSON.stringify({ state, intent, platform }),
    {
      httpOnly: true,
      secure: process.env.APP_ENV === 'production',
      sameSite: 'lax', // lax required: cookie must arrive on the cross-site redirect back from Google
      maxAge: 600, // 10 minutes
      path: '/',
    },
  );

  const params = new URLSearchParams({
    client_id: google.GOOGLE_CLIENT_ID,
    redirect_uri: `${config.NEXT_PUBLIC_BASE_URL}${GOOGLE_REDIRECT_PATH}`,
    response_type: 'code',
    scope: 'openid email',
    state,
    // Always show the account chooser, so the account is picked on purpose.
    prompt: 'select_account',
  });

  return NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params}`,
  );
}
