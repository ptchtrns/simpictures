import 'server-only';

import { getIntegration } from '@/lib/config';
import { ok, err } from '@/lib/utils/result';
import type { SessionUserRow } from '@/db/queries/sessions';

export async function getNewsletterStatus(user: SessionUserRow) {
  const [configError, brevo] = getIntegration('brevo');
  if (configError) return err({ reason: 'Config' as const });

  const response = await fetch(
    `https://api.brevo.com/v3/contacts/${user.email}`,
    {
      headers: { 'api-key': brevo.SECRET_BREVO_API_KEY },
    },
  );

  if (response.status === 404)
    return err({ reason: 'ContactNotFound' as const });
  if (!response.ok) return err({ reason: 'BrevoError' as const });

  const brevoData = await response.json();
  return ok({ blacklisted: brevoData.emailBlacklisted as boolean });
}

export async function subscribeNewsletter(user: SessionUserRow) {
  const [configError, brevo] = getIntegration('brevo');
  if (configError) return err({ reason: 'Config' as const });

  await fetch('https://api.brevo.com/v3/contacts', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-key': brevo.SECRET_BREVO_API_KEY,
    },
    body: JSON.stringify({ email: user.email, listIds: [2] }),
  });

  return ok(undefined);
}

export async function unsubscribeNewsletter(user: SessionUserRow) {
  const [configError, brevo] = getIntegration('brevo');
  if (configError) return err({ reason: 'Config' as const });

  const res = await fetch(`https://api.brevo.com/v3/contacts/${user.email}`, {
    method: 'DELETE',
    headers: { 'api-key': brevo.SECRET_BREVO_API_KEY },
  });

  console.log(res);

  return ok(undefined);
}
