import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import { searchMembers } from '@/services/members.service';

export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const q = searchParams.get('q');
    const limit = Number(searchParams.get('limit')) || 10;

    if (!q) {
      return NextResponse.json({ data: [] } satisfies ApiResponse);
    }

    const [, rows] = await searchMembers(q, limit);

    return NextResponse.json({ data: rows } satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
