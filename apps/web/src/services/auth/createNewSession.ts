import 'server-only';

import { v4 as uuidv4 } from 'uuid';
import { cookies, headers } from 'next/headers';
import { requestInfo } from '../../lib/utils/requestInfo';
import { insertSession } from '@/db/queries/sessions';

export async function createNewSession(userId: number, platform: string) {
  const headersList = await headers();
  const { ip, location } = requestInfo(headersList);
  const newUuid = uuidv4();

  const sixtyDaysFromNow: Date = new Date();
  sixtyDaysFromNow.setDate(sixtyDaysFromNow.getDate() + 60);

  await insertSession(
    userId,
    newUuid,
    ip,
    location,
    platform,
    sixtyDaysFromNow,
  );

  const cookieStore = await cookies();

  cookieStore.set({
    name: 'session',
    value: newUuid,
    httpOnly: true,
    path: '/',
    secure: true,
    sameSite: 'lax',
    expires: new Date(Date.now() + 60 * 60 * 24 * 30 * 1000),
  });
}
