import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import editSubmission from '@/services/submissions/editSubmission.service';
import { editSchema } from '@/schemas/picture.schema';
import handleValidationError from '@/lib/utils/handleValidationError';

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
    const result = await editSubmission(body);
    return NextResponse.json(result, {
      status: result.message == null && result.fieldErrors == null ? 200 : 400,
    });
  } catch (error) {
    console.error('Error processing submission:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
