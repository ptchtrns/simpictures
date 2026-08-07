import { NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsStaff } from '@/lib/utils/authPredicates';
import {
  pullCategorization,
  getPulledCategorization,
} from '@/services/categorization/pullCategorization.service';

export async function POST() {
  try {
    const user = await getSessionUser();
    if (!sessionUserIsStaff(user)) {
      return NextResponse.json(
        {
          message: 'Unauthorized to perform this action',
        } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const [error, data] = await pullCategorization(user);
    if (error) {
      switch (error.reason) {
        case 'NoPicturesAvailable':
          return NextResponse.json(
            {
              message: 'No uncategorized pictures available',
            } satisfies ApiResponse,
            { status: 404 },
          );
      }
    }

    return NextResponse.json({ data } satisfies ApiResponse);
  } catch (error) {
    console.error('Error pulling picture to categorize:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!sessionUserIsStaff(user)) {
      return NextResponse.json(
        {
          message: 'Unauthorized to perform this action',
        } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const [, data] = await getPulledCategorization(user);

    return NextResponse.json({ data } satisfies ApiResponse);
  } catch (error) {
    console.error('Error checking pulled categorization:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
