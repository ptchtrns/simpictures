import { NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import uploadLimit from '@/services/pictures/uploadLimit.service';

export async function GET() {
  try {
    const user = await getSessionUser();
    const result = await uploadLimit(user);
    return NextResponse.json({ data: result } satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
