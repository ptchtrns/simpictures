import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import rejectSubmission from '@/services/submissions/rejectSubmission.service';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const [error] = await rejectSubmission(body);

    if (error) {
      if (error.reason === 'Unauthorized') {
        return NextResponse.json(
          {
            message: 'Unauthorized to perform this action',
          } satisfies ApiResponse,
          { status: 403 },
        );
      }
      if (error.reason === 'PictureNotFound') {
        return NextResponse.json(
          { message: 'Picture not found' } satisfies ApiResponse,
          { status: 404 },
        );
      }
      if (error.reason === 'DecisionAlreadyTaken') {
        return NextResponse.json(
          { message: 'Decision already taken' } satisfies ApiResponse,
          { status: 409 },
        );
      }
      if (error.reason === 'ValidationError') {
        return NextResponse.json(
          {
            message: error.message,
            fieldErrors: error.fieldErrors,
          } satisfies ApiResponse,
          { status: 400 },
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
