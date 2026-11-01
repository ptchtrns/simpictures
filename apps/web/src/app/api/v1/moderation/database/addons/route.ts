import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import {
  addonErrorResponse,
  parseAddonBody,
  parseIdParam,
  parseOptionParam,
} from '@/lib/utils/catalogRequest';
import { ADDON_PRICING, ADDON_TYPES } from '@/schemas/catalog.schema';
import { createAddon, findAddons } from '@/services/moderation/catalog.service';

// Addon search of the find page and the database form pickers.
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
    const limit = Math.min(Number(searchParams.get('limit')) || 20, 100);
    const [, addons] = await findAddons(
      {
        q: (searchParams.get('q') ?? '').trim().slice(0, 255),
        flightsimId: parseIdParam(searchParams.get('flightsim_id')),
        type: parseOptionParam(ADDON_TYPES, searchParams.get('type')),
        pricing: parseOptionParam(ADDON_PRICING, searchParams.get('pricing')),
        developerId: parseIdParam(searchParams.get('developer_id')),
      },
      limit,
    );

    return NextResponse.json({ data: addons } satisfies ApiResponse);
  } catch (error) {
    console.error('Error searching addons:', error);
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

    const body = parseAddonBody(await request.json());
    if (body.response) return body.response;

    const [error, data] = await createAddon(body.data, user);
    if (error) return addonErrorResponse(error);

    return NextResponse.json({ data } satisfies ApiResponse, { status: 201 });
  } catch (error) {
    console.error('Error adding an addon:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
