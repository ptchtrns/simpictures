import 'server-only';

import { ok, err } from '@/lib/utils/result';
import { selectGdprExportRequestWithUser } from '@/db/queries/gdprExportRequests';
import { sendGdprExportEmail } from '@/services/email.service';

export async function handleGdprExportReady(requestId: string) {
  const request = await selectGdprExportRequestWithUser(requestId);
  if (!request) return err({ reason: 'RequestNotFound' as const });

  await sendGdprExportEmail({
    recipientEmail: request.email,
    recipientUsername: request.username,
    requestKey: request.id,
  });

  return ok(undefined);
}
