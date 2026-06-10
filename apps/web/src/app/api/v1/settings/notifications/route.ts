import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { notificationSettingsSchema } from '@/schemas/settings.schema';
import {
  getNotificationSettings,
  updateNotificationSettings,
} from '@/services/settings/notificationSettings.service';

export async function GET() {
  try {
    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { message: 'Unauthorized.' } satisfies ApiResponse,
        { status: 401 },
      );
    }

    const [, result] = await getNotificationSettings(user);

    return NextResponse.json({ data: result } satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { message: 'Unauthorized.' } satisfies ApiResponse,
        { status: 401 },
      );
    }

    const body = await request.json();
    const validation = notificationSettingsSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { message: 'Invalid notification settings.' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    await updateNotificationSettings(validation.data, user);

    return new NextResponse(null, { status: 204 });
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
