import { NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { markChangelogViewed } from '@/services/me/changelog.service';

export async function POST() {
  try {
    const user = await getSessionUser();

    if (!user) {
      return new NextResponse(null, { status: 204 });
    }

    await markChangelogViewed(user);

    return NextResponse.json({} satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
