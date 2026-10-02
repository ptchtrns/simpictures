import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsActive } from '@/lib/utils/authPredicates';
import { randomBytes } from 'crypto';
import { selectUserConnectionExists } from '@/db/queries/userConnections';
import { getConfig, getIntegration } from '@/lib/config';

// Allowlist prevents open redirects — only these keys are accepted as returnTo values
const RETURN_TO_ALLOWLIST = new Set(['settings', 'success']);

export async function GET(req: NextRequest) {
  const [configError, config] = getConfig();
  if (configError)
    return NextResponse.redirect(new URL('/auth/sign-in', req.url));

  const [integrationError, discord] = getIntegration('discord');
  if (integrationError)
    return NextResponse.redirect(
      new URL('/auth/connect/discord/error?reason=config_error', req.url),
    );

  const user = await getSessionUser();
  if (!user || !sessionUserIsActive(user))
    return NextResponse.redirect(new URL('/auth/sign-in', req.url));

  const existing = await selectUserConnectionExists(user.id, 'discord');
  if (existing)
    return NextResponse.redirect(
      new URL('/auth/connect/discord/already-connected', req.url),
    );

  const rawReturnTo = req.nextUrl.searchParams.get('returnTo') ?? 'settings';
  const returnToKey = RETURN_TO_ALLOWLIST.has(rawReturnTo)
    ? rawReturnTo
    : 'settings';

  // Generate cryptographically secure state token (256 bits of entropy)
  const state = randomBytes(32).toString('hex');

  // Store state and returnTo in a short-lived HttpOnly cookie.
  // Validated and deleted in the callback to prevent replay attacks.
  const cookieStore = await cookies();
  cookieStore.set(
    'discord_oauth_state',
    JSON.stringify({ state, returnTo: returnToKey }),
    {
      httpOnly: true,
      secure: process.env.APP_ENV === 'production',
      sameSite: 'lax', // lax required: cookie must arrive on the cross-site redirect back from Discord
      maxAge: 600, // 10 minutes
      path: '/',
    },
  );

  // Redirect to Discord authorization URL with state included
  const params = new URLSearchParams({
    client_id: discord.NEXT_PUBLIC_DISCORD_CLIENT_ID,
    redirect_uri: `${config.NEXT_PUBLIC_BASE_URL}/auth/connect/discord`,
    response_type: 'code',
    scope: 'identify',
    state,
  });

  return NextResponse.redirect(
    `https://discord.com/oauth2/authorize?${params}`,
  );
}
