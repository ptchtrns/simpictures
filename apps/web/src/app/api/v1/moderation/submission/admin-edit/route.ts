import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import adminEditSubmission from '@/services/submissions/adminEditSubmission.service';
import handleValidationError from '@/lib/utils/handleValidationError';
import {
  screeningMetadataFields,
  screeningMetadataSchema,
} from '@/schemas/pictureScreener.schema';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsAdmin } from '@/lib/utils/authPredicates';

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!sessionUserIsAdmin(user)) {
      return NextResponse.json(
        {
          message: 'Unauthorized to perform this action',
        } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const body = await req.json();
    const validation = screeningMetadataSchema.safeParse(body);
    if (!validation.success) {
      const { root, fieldErrors } = handleValidationError(
        validation.error,
        screeningMetadataFields,
      );
      return NextResponse.json(
        { message: root, fieldErrors } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const [error] = await adminEditSubmission(validation.data, user);
    if (error) {
      switch (error.reason) {
        case 'AdminOnly':
          return NextResponse.json(
            {
              message: 'Unauthorized to perform this action',
            } satisfies ApiResponse,
            { status: 403 },
          );
        case 'PictureNotFound':
          return NextResponse.json(
            { message: 'Picture not found' } satisfies ApiResponse,
            { status: 404 },
          );
        case 'NotEditable':
          return NextResponse.json(
            {
              message: 'Drafts and pictures in processing cannot be edited',
            } satisfies ApiResponse,
            { status: 409 },
          );
      }
    }

    return NextResponse.json({} satisfies ApiResponse);
  } catch (error) {
    console.error('Error editing picture:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
