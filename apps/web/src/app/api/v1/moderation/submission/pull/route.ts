import { NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsModerator } from '@/lib/utils/authPredicates';
import {
  pullSubmission,
  getPulledSubmission,
} from '@/services/submissions/pullSubmission.service';

export async function POST() {
  try {
    const user = await getSessionUser();
    if (!sessionUserIsModerator(user)) {
      return NextResponse.json(
        {
          message: 'Unauthorized to perform this action',
        } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const [error, data] = await pullSubmission(user);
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
    console.error('Error pulling submission:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!sessionUserIsModerator(user)) {
      return NextResponse.json(
        {
          message: 'Unauthorized to perform this action',
        } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const [, data] = await getPulledSubmission(user);

    return NextResponse.json({ data } satisfies ApiResponse);
  } catch (error) {
    console.error('Error checking pulled submission:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
