import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import {
  addonGroupErrorResponse,
  parseAddonGroupBody,
} from '@/lib/utils/catalogRequest';
import {
  createAddonGroup,
  searchAddonGroups,
} from '@/services/moderation/catalog.service';

// Group picker of the addon form.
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

    const q = (request.nextUrl.searchParams.get('q') ?? '').slice(0, 255);
    const [, groups] = await searchAddonGroups(q);

    return NextResponse.json({ data: groups } satisfies ApiResponse);
  } catch (error) {
    console.error('Error searching addon groups:', error);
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

    const body = parseAddonGroupBody(await request.json());
    if (body.response) return body.response;

    const [error, data] = await createAddonGroup(body.data, user);
    if (error) return addonGroupErrorResponse(error);

    return NextResponse.json({ data } satisfies ApiResponse, { status: 201 });
  } catch (error) {
    console.error('Error adding an addon group:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
