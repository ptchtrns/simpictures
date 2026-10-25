import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import handleValidationError from '@/lib/utils/handleValidationError';
import { createDeveloperSchema } from '@/schemas/catalog.schema';
import {
  createDeveloper,
  searchDevelopers,
} from '@/services/moderation/catalog.service';

const allowedFields = ['name'] as const;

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
    const [, developers] = await searchDevelopers(q);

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

    const validation = createDeveloperSchema.safeParse(await request.json());
    if (!validation.success) {
      const { root, fieldErrors } = handleValidationError(
        validation.error,
        allowedFields,
      );
      return NextResponse.json(
        { message: root, fieldErrors } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const [error, data] = await createDeveloper(validation.data, user);

    if (error) {
      switch (error.reason) {
        case 'DeveloperExists':
          return NextResponse.json(
            {
              fieldErrors: {
                name: 'A developer with this name already exists',
              },
            } satisfies ApiResponse,
            { status: 409 },
          );
        default:
          return NextResponse.json(
            { message: 'Unexpected error' } satisfies ApiResponse,
            { status: 500 },
          );
      }
    }

    return NextResponse.json({ data } satisfies ApiResponse, { status: 201 });
  } catch (error) {
    console.error('Error adding a developer:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
