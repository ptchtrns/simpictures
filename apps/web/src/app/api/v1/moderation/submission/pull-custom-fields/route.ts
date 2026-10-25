import { NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import {
  pullCustomFieldSubmission,
  getPulledCustomFieldSubmission,
} from '@/services/submissions/pullSubmission.service';

export async function POST() {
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

    const [error, data] = await pullCustomFieldSubmission(user);
    if (error) {
      switch (error.reason) {
        case 'NoSubmissionsAvailable':
          return NextResponse.json(
            { message: 'No submissions available' } satisfies ApiResponse,
            { status: 404 },
          );
      }
    }

    return NextResponse.json({ data } satisfies ApiResponse);
  } catch (error) {
    console.error('Error pulling custom-field submission:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}

export async function GET() {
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

    const [, data] = await getPulledCustomFieldSubmission(user);

    return NextResponse.json({ data } satisfies ApiResponse);
  } catch (error) {
    console.error('Error checking pulled custom-field submission:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
