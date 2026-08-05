import type { ReadonlyHeaders } from 'next/dist/server/web/spec-extension/adapters/headers';

/*
 * Stored on a security event whose client address could not be determined.
 * Never used as a rate-limit bucket — see hasTooManyAttempts.
 */
export const UNKNOWN_IP = 'unknown';

/*
 * The client address as the edge saw it.
 *
 * Vercel rewrites both of these headers on the way in, so a client cannot
 * forge them on a request that reached us through the platform. x-real-ip
 * carries a single address and is preferred; x-forwarded-for may carry a
 * chain, whose first entry is the client the edge connected to.
 *
 * Note that this trust depends on every request arriving through the edge. If
 * the app is ever exposed directly, both headers become client-controlled and
 * anything bucketed on them can be evaded.
 */
function clientIp(headers: ReadonlyHeaders): string {
  const realIp = headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;

  const forwardedFor = headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (forwardedFor) return forwardedFor;

  return UNKNOWN_IP;
}

export const requestInfo = (headers: ReadonlyHeaders) => {
  const ip = clientIp(headers);

  const city = headers.get('x-vercel-ip-city');
  const region = headers.get('x-vercel-ip-country-region');
  const countryCode = headers.get('x-vercel-ip-country');

  const country = countryCode
    ? new Intl.DisplayNames(['en'], { type: 'region' }).of(countryCode)
    : null;

  const location =
    [city, region, country].filter(Boolean).join(', ') || 'unknown';

  return { ip, location };
};
