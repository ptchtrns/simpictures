import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import {
  developerErrorResponse,
  parseDeveloperBody,
  parseOptionParam,
} from '@/lib/utils/catalogRequest';
import { DEVELOPER_TYPES } from '@/schemas/catalog.schema';
import {
  createDeveloper,
  findDevelopers,
} from '@/services/moderation/catalog.service';

// Developer search of the find page and the database form pickers.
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
    const limit = Math.min(Number(searchParams.get('limit')) || 15, 100);
    const type = parseOptionParam(DEVELOPER_TYPES, searchParams.get('type'));
    const [, developers] = await findDevelopers(
      { q: (searchParams.get('q') ?? '').trim().slice(0, 255), type },
      limit,
    );

    return NextResponse.json({ data: developers } satisfies ApiResponse);
  } catch (error) {
    console.error('Error searching developers:', error);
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

    const body = parseDeveloperBody(await request.json());
    if (body.response) return body.response;

    const [error, data] = await createDeveloper(body.data, user);
    if (error) return developerErrorResponse(error);

    return NextResponse.json({ data } satisfies ApiResponse, { status: 201 });
  } catch (error) {
    console.error('Error adding a developer:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
