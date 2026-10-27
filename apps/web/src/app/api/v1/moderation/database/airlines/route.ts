import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import {
  createAirline,
  findAirlines,
} from '@/services/moderation/catalog.service';
import { airlineErrorResponse, parseAirlineBody } from './airlineRequest';

export async function GET(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!sessionUserIsDatabaseManager(user)) {
      return NextResponse.json(
        {
          message: 'Unauthorized to perform this action',
        } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const q = (searchParams.get('q') ?? '').trim().slice(0, 255);
    const limit = Math.min(Number(searchParams.get('limit')) || 20, 100);

    if (!q) {
      return NextResponse.json({ data: [] } satisfies ApiResponse);
    }

    const [, airlines] = await findAirlines(q, limit);

    return NextResponse.json({ data: airlines } satisfies ApiResponse);
  } catch (error) {
    console.error('Error searching airlines:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!sessionUserIsDatabaseManager(user)) {
      return NextResponse.json(
        {
          message: 'Unauthorized to perform this action',
        } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const body = parseAirlineBody(await request.json());
    if (body.response) return body.response;

    const [error, data] = await createAirline(body.data, user);
    if (error) return airlineErrorResponse(error);

    return NextResponse.json({ data } satisfies ApiResponse, { status: 201 });
  } catch (error) {
    console.error('Error adding an airline:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
