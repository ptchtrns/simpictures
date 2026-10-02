import 'server-only';

import { ok, err } from '@/lib/utils/result';
import { getIntegration } from '@/lib/config';
import {
  selectUserByEmailAndKey,
  updateUserEmailVerified,
} from '@/db/queries/users';

export async function confirmEmail(email: string, emailKey: string) {
  const user = await selectUserByEmailAndKey(email, emailKey);
  if (!user) return err({ reason: 'InvalidData' as const });

  // Without Brevo (development) the newsletter contact is not created.
  const [brevoError, brevo] = getIntegration('brevo');
  if (!brevoError && user.newsletter) {
    await fetch('https://api.brevo.com/v3/contacts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': brevo.SECRET_BREVO_API_KEY,
      },
      body: JSON.stringify({ email, listIds: [2] }),
    });
  }

  await updateUserEmailVerified(user.id);
  return ok(undefined);
}
