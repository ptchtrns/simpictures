import { NextResponse } from 'next/server';
import { cookies, headers } from 'next/headers';
import pool from '@/lib/db/pool';
import {
  createErrorResponse,
  createResponse,
} from '@/lib/utils/createResponse';
import { getSessionUser } from '@/lib/services/auth/getSessionUser';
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

    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('session')?.value;

    if (!sessionCookie) {
      return NextResponse.json(createErrorResponse('No session found.'), {
        status: 400,
      });
    }

    await pool.query('DELETE FROM sessions WHERE uuid = $1', [sessionCookie]);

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

    const response = NextResponse.json(createResponse(undefined, 'Signed out'));
    response.cookies.delete('session');
    return response;
  } catch (e) {
    return NextResponse.json(createErrorResponse('Failed to log out: ' + e), {
      status: 500,
    });
  }
}
