import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsActive } from '@/lib/utils/authPredicates';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import { upsertUserConnection } from '@/db/queries/userConnections';
import { getConfig, getIntegration } from '@/lib/config';

// Must match the allowlist in initiate/route.ts
const RETURN_TO_PATHS: Record<string, string> = {
  settings: '/settings/account',
  success: '/auth/connect/discord/success',
};

const paramsSchema = z.object({
  code: z.string().min(1).max(512),
  state: z.string().min(64).max(64), // hex-encoded 32 bytes = 64 chars
});

function errorRedirect(req: NextRequest, reason: string) {
  const url = new URL('/auth/connect/discord/error', req.url);
  url.searchParams.set('reason', reason);
  return NextResponse.redirect(url);
}

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || !sessionUserIsActive(user))
    return NextResponse.redirect(new URL('/auth/sign-in', req.url));

  const { searchParams } = req.nextUrl;
  const discordError = searchParams.get('error');
  const code = searchParams.get('code') ?? undefined;
  const returnedState = searchParams.get('state') ?? undefined;

  if (discordError) return errorRedirect(req, 'denied');

  const parsed = paramsSchema.safeParse({ code, state: returnedState });
  if (!parsed.success) return errorRedirect(req, 'invalid_params');

  // Read and immediately delete the stored OAuth state cookie to prevent replay
  const cookieStore = await cookies();
  const rawCookie = cookieStore.get('discord_oauth_state')?.value;
  cookieStore.delete('discord_oauth_state');

  if (!rawCookie) return errorRedirect(req, 'missing_state');

  let storedState: string;
  let returnToKey: string;
  try {
    const cookieData = JSON.parse(rawCookie) as {
      state: string;
      returnTo: string;
    };
    storedState = cookieData.state;
    returnToKey = cookieData.returnTo;
  } catch {
    return errorRedirect(req, 'malformed_state');
  }

  // Validate state matches what was generated during initiation
  if (parsed.data.state !== storedState)
    return errorRedirect(req, 'state_mismatch');

  // Validate returnTo against allowlist before using it as a redirect target
  const redirectPath = RETURN_TO_PATHS[returnToKey] ?? '/settings/account';

  const [configError, config] = getConfig();
  const [integrationError, discord] = getIntegration('discord');
  if (configError || integrationError)
    return errorRedirect(req, 'config_error');

  try {
    const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: discord.NEXT_PUBLIC_DISCORD_CLIENT_ID,
        client_secret: discord.DISCORD_CLIENT_SECRET,
        grant_type: 'authorization_code',
        code: parsed.data.code,
        redirect_uri: `${config.NEXT_PUBLIC_BASE_URL}/auth/connect/discord`,
      }),
    });

    if (!tokenRes.ok) return errorRedirect(req, 'token_exchange_failed');

    const { access_token } = await tokenRes.json();

    const userRes = await fetch('https://discord.com/api/users/@me', {
      headers: { Authorization: `Bearer ${access_token}` },
    });

    if (!userRes.ok) return errorRedirect(req, 'user_fetch_failed');

    const { id, username } = await userRes.json();

    await upsertUserConnection(user.id, 'discord', id, username);

    await sendDiscordMessage({ type: 'discord_connect', discordUserId: id });
  } catch {
    return errorRedirect(req, 'unexpected_error');
  }

  return NextResponse.redirect(new URL(redirectPath, req.url));
}
