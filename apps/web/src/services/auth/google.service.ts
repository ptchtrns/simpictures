import 'server-only';

import { ok, err } from '@/lib/utils/result';
import { getConfig, getIntegration } from '@/lib/config';

export const GOOGLE_REDIRECT_PATH = '/auth/connect/google';

type GoogleUserInfo = {
  sub: string;
  email?: string;
  email_verified?: boolean;
};

/* Exchanges the authorization code for the Google account's ID and e-mail. */
export async function fetchGoogleIdentity(code: string) {
  const [configError, config] = getConfig();
  const [integrationError, google] = getIntegration('google');
  if (configError || integrationError)
    return err({ reason: 'Config' as const });

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: google.GOOGLE_CLIENT_ID,
      client_secret: google.GOOGLE_CLIENT_SECRET,
      grant_type: 'authorization_code',
      code,
      redirect_uri: `${config.NEXT_PUBLIC_BASE_URL}${GOOGLE_REDIRECT_PATH}`,
    }),
  });
  if (!tokenRes.ok) return err({ reason: 'TokenExchange' as const });

  const { access_token } = await tokenRes.json();

  const userRes = await fetch(
    'https://openidconnect.googleapis.com/v1/userinfo',
    { headers: { Authorization: `Bearer ${access_token}` } },
  );
  if (!userRes.ok) return err({ reason: 'UserFetch' as const });

  const info = (await userRes.json()) as GoogleUserInfo;
  // Accounts are matched by e-mail on sign-up, so it must be Google-verified.
  if (!info.sub || !info.email || info.email_verified !== true)
    return err({ reason: 'EmailUnverified' as const });

  return ok({ id: info.sub, email: info.email.toLowerCase() });
}
