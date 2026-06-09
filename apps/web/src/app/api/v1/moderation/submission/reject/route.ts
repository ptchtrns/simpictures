import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import rejectSubmission from '@/services/submissions/rejectSubmission.service';
import handleValidationError from '@/lib/utils/handleValidationError';
import { rejectSchema } from '@/schemas/picture.schema';

const allowedFields = ['picture', 'screenerNotes', 'rejectionReason'] as const;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validation = rejectSchema.safeParse(body);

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
    const result = await rejectSubmission(body);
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
