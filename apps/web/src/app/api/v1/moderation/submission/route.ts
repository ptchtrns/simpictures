import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import submission, {
  SubmissionPayload,
} from '@/services/submissions/submission.service';

export async function POST(req: NextRequest) {
  try {
    const body: SubmissionPayload = await req.json();
    const result = await submission(body);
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
