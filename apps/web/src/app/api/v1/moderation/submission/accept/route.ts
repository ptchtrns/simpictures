import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import acceptSubmission from '@/services/submissions/acceptSubmission.service';
import handleValidationError from '@/lib/utils/handleValidationError';
import { acceptSchema } from '@/schemas/picture.schema';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsModerator } from '@/lib/utils/authPredicates';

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
  'locationType',
  'locationAirport',
  'customLocation',
  'description',
  'addons',
  'screenerNotes',
] as const;

export async function POST(req: NextRequest) {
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

    const body = await req.json();
    const validation = acceptSchema.safeParse(body);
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

    const [error] = await acceptSubmission(validation.data, user);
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
