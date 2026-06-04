import { NextResponse } from 'next/server';
import { cookies, headers } from 'next/headers';
import pool from '@/lib/db/pool';
import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import {
  createErrorResponse,
  createResponse,
} from '@/lib/utils/createResponse';
import { addEvent } from '@/lib/services/securityEvents';
import { requestInfo } from '@/lib/services/requestInfo';

export async function POST() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(createErrorResponse('Unauthorized.'), {
        status: 401,
      });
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

    const response = NextResponse.json({
      ...createResponse(undefined),
      redirectTo: '/auth/',
    });
    response.cookies.delete('session');
    return response;
  } catch (e) {
    return NextResponse.json(createErrorResponse('Failed to log out: ' + e), {
      status: 500,
    });
  }
}
