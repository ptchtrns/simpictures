import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { ApiResponse } from '@/app/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { deleteAllSessions } from '@/services/auth/signOutAll.service';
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

    await deleteAllSessions(user);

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
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
