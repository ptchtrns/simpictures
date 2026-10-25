import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import handleValidationError from '@/lib/utils/handleValidationError';
import { ignoreRejectReasonsSchema } from '@/schemas/pictureScreener.schema';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserCanScreen } from '@/lib/utils/authPredicates';
import { setIgnoreRejectReasons } from '@/services/submissions/ignoreRejectReasons.service';

const allowedFields = ['picture', 'ignore'] as const;

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!sessionUserCanScreen(user)) {
      return NextResponse.json(
        {
          message: 'Unauthorized to perform this action',
        } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const validation = ignoreRejectReasonsSchema.safeParse(await req.json());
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

    const [error, data] = await setIgnoreRejectReasons(
      validation.data.picture,
      validation.data.ignore,
      user,
    );

    if (error) {
      switch (error.reason) {
        case 'PictureNotFound':
          return NextResponse.json(
            { message: 'Picture not found' } satisfies ApiResponse,
            { status: 404 },
          );
        case 'DecisionAlreadyTaken':
          return NextResponse.json(
            { message: 'Decision already taken' } satisfies ApiResponse,
            { status: 409 },
          );
        case 'NotEscalated':
          return NextResponse.json(
            {
              message: 'This submission is not escalated',
            } satisfies ApiResponse,
            { status: 409 },
          );
        case 'EscalatedSeniorScreenerOnly':
          return NextResponse.json(
            {
              message: 'Only senior screeners can act on escalated pictures',
            } satisfies ApiResponse,
            { status: 403 },
          );
        default:
          return NextResponse.json(
            { message: 'Unexpected error' } satisfies ApiResponse,
            { status: 500 },
          );
      }
    }

    return NextResponse.json({ data } satisfies ApiResponse);
  } catch (error) {
    console.error('Error overriding rejection reasons:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
