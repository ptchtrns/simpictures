import { NextResponse } from 'next/server';
import { cookies, headers } from 'next/headers';
import { ApiResponse } from '@/app/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { deleteSession } from '@/services/auth/signOut.service';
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

    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('session')?.value;

    if (!sessionCookie) {
      return NextResponse.json(
        { message: 'No session found.' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    await deleteSession(sessionCookie);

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

    const response = NextResponse.json({
      message: 'Signed out',
    } satisfies ApiResponse);
    response.cookies.delete('session');
    return response;
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
