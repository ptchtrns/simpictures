import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import { getMember } from '@/services/member.service';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;

    const id = searchParams.get('id')
      ? Number(searchParams.get('id'))
      : undefined;

    if (id !== undefined && (!Number.isInteger(id) || id <= 0)) {
      return NextResponse.json(
        { message: "'id' must be a positive integer" } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const username = searchParams.get('username')?.trim();

    if (username !== undefined && username.length === 0) {
      return NextResponse.json(
        { message: "'username' cannot be empty" } satisfies ApiResponse,
        { status: 400 },
      );
    }

    if (id === undefined && !username) {
      return NextResponse.json(
        {
          message: "Either 'id' or 'username' must be provided",
        } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const [error, data] = await getMember({ id, username });

    if (error) {
      switch (error.reason) {
        case 'MemberNotFound':
          return NextResponse.json(
            { message: 'Member not found' } satisfies ApiResponse,
            { status: 404 },
          );
        default:
          return NextResponse.json(
            { message: 'Unexpected error' } satisfies ApiResponse,
            { status: 500 },
          );
      }
    }

    return NextResponse.json({ data } satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
