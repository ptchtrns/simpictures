import 'server-only';

import { NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import type { SessionUserRow } from '@/db/queries/sessions';
import { sessionNeedsIdentityCheck } from '@/services/auth/identityCheck.service';

/* Clients answer this response with useIdentityCheckedFetch. */
export const identityCheckRequiredResponse = () =>
  NextResponse.json(
    {
      message: 'Confirm it is you with a passkey first.',
      identityCheckRequired: true,
    } satisfies ApiResponse,
    { status: 403 },
  );

/*
 * Response of a sensitive route whose session has no recent identity check,
 * null when it may go on.
 */
export async function identityCheckResponse(user: SessionUserRow) {
  return (await sessionNeedsIdentityCheck(user))
    ? identityCheckRequiredResponse()
    : null;
}
