import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import {
  addonGroupErrorResponse,
  parseAddonGroupBody,
  parseCatalogId,
} from '@/lib/utils/catalogRequest';
import { updateAddonGroup } from '@/services/moderation/catalog.service';
import { getAddonGroupDetails } from '@/services/data/data.service';

// Addon group with its addons and links, for the edit form in a modal.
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

    const id = parseCatalogId((await params).id);
    if (!id) {
      return NextResponse.json(
        { message: 'Invalid ID' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const [error, data] = await getAddonGroupDetails(id);
    if (error) return addonGroupErrorResponse(error);

    return NextResponse.json({ data } satisfies ApiResponse);
  } catch (error) {
    console.error('Error getting an addon group:', error);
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

    const id = parseCatalogId((await params).id);
    if (!id) {
      return NextResponse.json(
        { message: 'Invalid ID' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const body = parseAddonGroupBody(await request.json());
    if (body.response) return body.response;

    const [error, data] = await updateAddonGroup(id, body.data, user);
    if (error) return addonGroupErrorResponse(error);

    return NextResponse.json({ data } satisfies ApiResponse);
  } catch (error) {
    console.error('Error editing an addon group:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
