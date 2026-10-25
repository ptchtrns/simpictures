import { NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsSeniorScreener } from '@/lib/utils/authPredicates';
import {
  pullEscalatedSubmission,
  getPulledEscalatedSubmission,
} from '@/services/submissions/pullSubmission.service';

export async function POST() {
  try {
    const user = await getSessionUser();
    if (!sessionUserIsSeniorScreener(user)) {
      return NextResponse.json(
        {
          message: 'Unauthorized to perform this action',
        } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const [error, data] = await pullEscalatedSubmission(user);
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
    console.error('Error pulling escalated submission:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!sessionUserIsSeniorScreener(user)) {
      return NextResponse.json(
        {
          message: 'Unauthorized to perform this action',
        } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const [, data] = await getPulledEscalatedSubmission(user);

    return NextResponse.json({ data } satisfies ApiResponse);
  } catch (error) {
    console.error('Error checking pulled escalated submission:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
