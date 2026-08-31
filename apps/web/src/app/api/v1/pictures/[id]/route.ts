import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { pictureDraftSchema } from '@/schemas/pictureUpload.schema';
import handleValidationError from '@/lib/utils/handleValidationError';
import { savePictureDraft } from '@/services/pictures/editPicture.service';

const allowedFields = [
  'flightsim',
  'category',
  'subcategory',
  'aircraft',
  'aircraftCustom',
  'aircraftReg',
  'airline',
  'airlineCustom',
  'departure',
  'arrival',
  'flightNumber',
  'callsign',
  'blockTime',
  'locationAirport',
  'customLocation',
  'addons',
  'description',
  'license',
] as const;

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const id = Number((await params).id);

    if (!id || isNaN(id)) {
      return NextResponse.json(
        { message: 'Invalid picture ID.' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { message: 'Unauthorized.' } satisfies ApiResponse,
        { status: 401 },
      );
    }

    const validation = pictureDraftSchema.safeParse(await req.json());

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

    const [error] = await savePictureDraft(id, validation.data, user);

    if (error) {
      switch (error.reason) {
        case 'PictureNotFound':
          return NextResponse.json(
            { message: 'Picture not found.' } satisfies ApiResponse,
            { status: 404 },
          );
        case 'Forbidden':
          return NextResponse.json(
            { message: 'Forbidden.' } satisfies ApiResponse,
            { status: 403 },
          );
        case 'NotEditable':
          return NextResponse.json(
            {
              message: 'Please wait for processing to finish.',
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

    return NextResponse.json({} satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
