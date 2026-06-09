import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import pool from '@/lib/db/pool';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { ApiResponse } from '@/app/types/response';
import { addEvent } from '@/services/securityEvents.service';
import { requestInfo } from '@/lib/utils/requestInfo';

export async function POST() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { message: 'Unauthorized.' } satisfies ApiResponse,
        { status: 401 },
      );
    }

    await pool.query('DELETE FROM sessions WHERE user_id = $1', [user.id]);

    const { ip, location } = requestInfo(await headers());

    await addEvent({
      type: 'sign_out_all',
      successful: true,
      ip,
      location,
      userId: user.id,
      identifier: user.username,
      resultCode: 'signed_out',
    });

    const response = NextResponse.json({} satisfies ApiResponse);
    response.cookies.delete('session');
    return response;
  } catch (e) {
    return NextResponse.json(
      { message: 'Failed to log out: ' + e } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
