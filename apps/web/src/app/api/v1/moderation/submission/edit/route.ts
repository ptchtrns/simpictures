import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import editSubmission from '@/services/submissions/editSubmission.service';
import handleValidationError from '@/lib/utils/handleValidationError';
import { editSchema } from '@/schemas/pictureScreener.schema';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserCanScreen } from '@/lib/utils/authPredicates';

const allowedFields = [
  'picture',
  'aircraft',
  'aircraftReg',
  'airline',
  'departure',
  'arrival',
  'flightNumber',
  'callsign',
  'blockTime',
  'subcategory',
  'locationAirport',
  'customLocation',
  'description',
  'addons',
  'screenerNotes',
] as const;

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

    const body = await req.json();
    const validation = editSchema.safeParse(body);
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

    const [error] = await editSubmission(validation.data, user);
    if (error) {
      switch (error.reason) {
        case 'PictureNotFound':
          return NextResponse.json(
            { message: 'Picture not found' } satisfies ApiResponse,
            { status: 404 },
          );
        case 'EscalatedSeniorScreenerOnly':
          return NextResponse.json(
            {
              message: 'Only senior screeners can act on escalated pictures',
            } satisfies ApiResponse,
            { status: 403 },
          );
        case 'CustomFieldsDatabaseManagerOnly':
          return NextResponse.json(
            {
              message:
                'Only database managers can act on pictures with custom fields',
            } satisfies ApiResponse,
            { status: 403 },
          );
        case 'ScreenerOnly':
          return NextResponse.json(
            {
              message: 'Only screeners can act on this picture',
            } satisfies ApiResponse,
            { status: 403 },
          );
        case 'NotCustomFieldQueue':
          return NextResponse.json(
            {
              message:
                'Save is only available for pictures with unresolved custom fields',
            } satisfies ApiResponse,
            { status: 403 },
          );
      }
    }

    return NextResponse.json({} satisfies ApiResponse);
  } catch (error) {
    console.error('Error processing submission:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
