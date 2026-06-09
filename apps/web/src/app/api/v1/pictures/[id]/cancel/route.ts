import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import cancelPicture from '@/services/submissions/cancelSubmission.service';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const id = (await params).id;

    if (!id) {
      return NextResponse.json(
        { message: 'Invalid ID.' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const success = await cancelPicture(id);

    if (!success) {
      return NextResponse.json(
        { message: 'Failed to cancel picture.' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    return NextResponse.json({} satisfies ApiResponse);
  } catch (error) {
    console.error('Error cancelling picture:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
