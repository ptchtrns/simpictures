import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsActive } from '@/lib/utils/authPredicates';
import {
  upsertUserConnection,
  selectUserConnectionExists,
} from '@/db/queries/userConnections';
import { syncPatreonRoles } from '@/services/patreon/patreonRoleSync.service';
import { getConfig, getIntegration } from '@/lib/config';

const paramsSchema = z.object({
  code: z.string().min(1).max(512),
  state: z.string().min(64).max(64), // hex-encoded 32 bytes = 64 chars
});

type PatreonIdentityResponse = {
  data: {
    id: string;
    attributes: { full_name: string };
    relationships: { memberships: { data: { id: string }[] } };
  };
  included?: {
    id: string;
    type: 'member' | 'tier';
    attributes?: { title?: string };
    relationships?: { currently_entitled_tiers?: { data: { id: string }[] } };
  }[];
};

function errorRedirect(req: NextRequest, reason: string) {
  const url = new URL('/auth/connect/patreon/error', req.url);
  url.searchParams.set('reason', reason);
  return NextResponse.redirect(url);
}

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || !sessionUserIsActive(user))
    return NextResponse.redirect(new URL('/auth/sign-in', req.url));

  const { searchParams } = req.nextUrl;
  const patreonError = searchParams.get('error');
  const code = searchParams.get('code') ?? undefined;
  const returnedState = searchParams.get('state') ?? undefined;

  if (patreonError) return errorRedirect(req, 'denied');

  const parsed = paramsSchema.safeParse({ code, state: returnedState });
  if (!parsed.success) return errorRedirect(req, 'invalid_params');

  // Re-check for a race between two link attempts in separate tabs.
  if (await selectUserConnectionExists(user.id, 'patreon'))
    return NextResponse.redirect(
      new URL('/auth/connect/patreon/already-connected', req.url),
    );

  // Read and immediately delete the stored OAuth state cookie to prevent replay
  const cookieStore = await cookies();
  const storedState = cookieStore.get('patreon_oauth_state')?.value;
  cookieStore.delete('patreon_oauth_state');

  if (!storedState) return errorRedirect(req, 'missing_state');
  if (parsed.data.state !== storedState)
    return errorRedirect(req, 'state_mismatch');

  const [configError, config] = getConfig();
  const [integrationError, patreon] = getIntegration('patreon');
  if (configError || integrationError)
    return errorRedirect(req, 'config_error');

  try {
    const tokenRes = await fetch('https://www.patreon.com/api/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: patreon.NEXT_PUBLIC_PATREON_CLIENT_ID,
        client_secret: patreon.PATREON_CLIENT_SECRET,
        grant_type: 'authorization_code',
        code: parsed.data.code,
        redirect_uri: `${config.NEXT_PUBLIC_BASE_URL}/auth/connect/patreon`,
      }),
    });

    if (!tokenRes.ok) return errorRedirect(req, 'token_exchange_failed');

    const { access_token } = await tokenRes.json();

    const identityUrl = new URL(
      'https://www.patreon.com/api/oauth2/v2/identity',
    );
    identityUrl.searchParams.set(
      'include',
      'memberships.currently_entitled_tiers',
    );
    identityUrl.searchParams.set('fields[user]', 'full_name');
    identityUrl.searchParams.set('fields[tier]', 'title');

    const identityRes = await fetch(identityUrl, {
      headers: { Authorization: `Bearer ${access_token}` },
    });

    if (!identityRes.ok) return errorRedirect(req, 'user_fetch_failed');

    const identity = (await identityRes.json()) as PatreonIdentityResponse;
    const patreonUserId = identity.data.id;
    const fullName = identity.data.attributes.full_name;

    const member = identity.included?.find((item) => item.type === 'member');
    const tierIds =
      member?.relationships?.currently_entitled_tiers?.data.map(
        (tier) => tier.id,
      ) ?? [];

    await upsertUserConnection(
      user.id,
      'patreon',
      patreonUserId,
      fullName,
      member?.id,
    );

    await syncPatreonRoles(patreonUserId, tierIds);
  } catch {
    return errorRedirect(req, 'unexpected_error');
  }

  return NextResponse.redirect(new URL('/settings/account', req.url));
}
