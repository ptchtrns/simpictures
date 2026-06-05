import { NextRequest, NextResponse } from 'next/server';
import {
  createErrorResponse,
  createResponse,
} from '@/lib/utils/createResponse';
import cancelPicture from '@/services/submissions/cancelSubmission.service';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const id = (await params).id;

    if (!id) {
      return NextResponse.json(createErrorResponse('Invalid ID.'), {
        status: 400,
      });
    }

    const success = await cancelPicture(id);

    if (!success) {
      return NextResponse.json(
        createErrorResponse('Failed to cancel picture.'),
        { status: 400 },
      );
    }

    return NextResponse.json(createResponse());
  } catch (error) {
    console.error('Error cancelling picture:', error);
    return NextResponse.json(createErrorResponse('Unexpected error'), {
      status: 500,
    });
  }
}
