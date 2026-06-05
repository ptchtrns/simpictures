import 'server-only';

import { v4 as uuidv4 } from 'uuid';
import { cookies, headers } from 'next/headers';
import pool from '@/lib/db/pool';
import { requestInfo } from '../../lib/utils/requestInfo';

export async function createNewSession(userId: number, platform: string) {
  try {
    const headersList = await headers();

    const { ip, location } = requestInfo(headersList);

    const newUuid = uuidv4();

    const sixtyDaysFromNow: Date = new Date();
    sixtyDaysFromNow.setDate(sixtyDaysFromNow.getDate() + 60);

    await pool.query(
      `INSERT INTO sessions (user_id, uuid, ip, location, platform, until) VALUES ($1, $2, $3, $4, $5, $6) `,
      [userId, newUuid, ip, location, platform, sixtyDaysFromNow],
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
  } catch (error) {
    console.log(error);
    return false;
  }
  return true;
}
