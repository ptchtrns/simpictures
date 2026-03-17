'use server';

import { cookies, headers } from 'next/headers';
import pgConnect from '@/lib/db/pgConnect';
import { createErrorResponse } from '@/lib/utils/createResponse';
import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import { addEvent } from '@/lib/services/securityEvents';
import { requestInfo } from '@/lib/services/requestInfo';

export async function signOut() {
  const client = await pgConnect();
  try {
    const user = await getSessionUser();

    if (!user) {
      return createErrorResponse('Unauthorized.');
    }

    const cookieStore = await cookies();

    const userSessionCookie = cookieStore.get('session')?.value;

    if (!userSessionCookie) {
      // if there is no session cookie and the page requires authorizaion, redirect to denied
      return { message: 'Failed to log out' };
    }

    await client.query('DELETE FROM sessions WHERE uuid = $1', [
      userSessionCookie,
    ]);

    cookieStore.delete('session');

    const { ip, location } = requestInfo(await headers());

    await addEvent({
      type: 'sign_out',
      successful: true,
      ip,
      location,
      userId: user.id,
      identifier: user.username,
      resultCode: 'signed_out',
    });
  } catch (e) {
    return { message: 'Failed to log out: ' + e };
  }
}
