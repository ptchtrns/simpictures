import { NextRequest, NextResponse } from 'next/server';
import { createErrorResponse } from '@/lib/utils/createResponse';
import submission, {
  SubmissionPayload,
} from '@/services/submissions/submission.service';

export async function POST(req: NextRequest) {
  try {
    const body: SubmissionPayload = await req.json();
    const result = await submission(body);
    return NextResponse.json(result, { status: result.success ? 200 : 400 });
  } catch (error) {
    console.error('Error processing submission:', error);
    return NextResponse.json(createErrorResponse('Unexpected error'), {
      status: 500,
    });
  }
}
