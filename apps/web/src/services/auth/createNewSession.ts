import 'server-only';

import { v4 as uuidv4 } from 'uuid';
import { cookies, headers } from 'next/headers';
import { requestInfo } from '../../lib/utils/requestInfo';
import { hashSessionToken } from '@/lib/utils/sessionToken';
import { insertSession } from '@/db/queries/sessions';

/* A verified session has just passed a passkey or recovery code check. */
export async function createNewSession(
  userId: number,
  platform: string,
  verified = false,
) {
  const headersList = await headers();
  const { ip, location } = requestInfo(headersList);
  const newUuid = uuidv4();

  const sixtyDaysFromNow: Date = new Date();
  sixtyDaysFromNow.setDate(sixtyDaysFromNow.getDate() + 60);

  const id = await insertSession(
    userId,
    hashSessionToken(newUuid),
    ip,
    location,
    platform,
    sixtyDaysFromNow,
    verified,
  );

  const cookieStore = await cookies();

  cookieStore.set({
    name: 'session',
    value: newUuid,
    httpOnly: true,
    path: '/',
    secure: true,
    sameSite: 'lax',
    expires: sixtyDaysFromNow,
  });

  return { id, ip, location };
}
