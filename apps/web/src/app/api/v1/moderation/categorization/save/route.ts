import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { categorizePicture } from '@/services/categorization/categorizePicture.service';
import handleValidationError from '@/lib/utils/handleValidationError';
import { categorizeSchema } from '@/schemas/pictureMisc.schema';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsStaff } from '@/lib/utils/authPredicates';

const allowedFields = ['picture', 'category', 'subcategory'] as const;

export async function POST(req: NextRequest) {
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

    const body = await req.json();
    const validation = categorizeSchema.safeParse(body);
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

    const [error] = await categorizePicture(validation.data, user);
    if (error) {
      switch (error.reason) {
        case 'PictureNotFound':
          return NextResponse.json(
            { message: 'Picture not found' } satisfies ApiResponse,
            { status: 404 },
          );
        case 'NotAssigned':
          return NextResponse.json(
            {
              message: 'This picture is not assigned to you',
            } satisfies ApiResponse,
            { status: 403 },
          );
        case 'AlreadyCategorized':
          return NextResponse.json(
            {
              message: 'This picture already has a category',
            } satisfies ApiResponse,
            { status: 409 },
          );
      }
    }

    return NextResponse.json({} satisfies ApiResponse);
  } catch (error) {
    console.error('Error categorizing picture:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
