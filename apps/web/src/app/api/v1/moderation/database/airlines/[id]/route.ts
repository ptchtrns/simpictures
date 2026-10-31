import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import { updateAirline } from '@/services/moderation/catalog.service';
import { getAirlineDetails } from '@/services/data/data.service';
import { airlineErrorResponse, parseAirlineBody } from '../airlineRequest';

// Airline with all its dated rows, for the edit form in a modal.
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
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

    const id = Number((await params).id);
    if (!Number.isSafeInteger(id) || id <= 0) {
      return NextResponse.json(
        { message: 'Invalid ID' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const [error, data] = await getAirlineDetails(id);
    if (error) return airlineErrorResponse(error);

    return NextResponse.json({ data } satisfies ApiResponse);
  } catch (error) {
    console.error('Error getting an airline:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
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

    const id = Number((await params).id);
    if (!Number.isSafeInteger(id) || id <= 0) {
      return NextResponse.json(
        { message: 'Invalid ID' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const body = parseAirlineBody(await request.json());
    if (body.response) return body.response;

    const [error, data] = await updateAirline(id, body.data, user);
    if (error) return airlineErrorResponse(error);

    return NextResponse.json({ data } satisfies ApiResponse);
  } catch (error) {
    console.error('Error editing an airline:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
