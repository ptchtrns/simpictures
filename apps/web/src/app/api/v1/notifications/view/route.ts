import { NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { viewNotificationsSchema } from '@/schemas/notification.schema';
import { markNotificationsViewed } from '@/services/notifications/notifications.service';

export async function POST(req: Request) {
  try {
    let id: number | null = null;

    try {
      const body = await req.json();
      const validation = viewNotificationsSchema.safeParse(body);
      id = validation.success ? (validation.data.id ?? null) : null;
    } catch {
      id = null;
    }

    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { message: 'Unauthorized.' } satisfies ApiResponse,
        { status: 401 },
      );
    }

    await markNotificationsViewed(user, id);

    return NextResponse.json({} satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
