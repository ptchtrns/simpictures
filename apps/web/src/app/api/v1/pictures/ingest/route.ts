import { NextRequest, NextResponse } from 'next/server';
import { createErrorResponse, createResponse } from '@/lib/utils/createResponse';
import cancelPicture from '@/lib/pictures/cancelPicture';

export async function POST(
  req: NextRequest,
) {
  try {
    return NextResponse.json(createResponse());
  } catch (error) {
    console.error('Error cancelling picture:', error);
    return NextResponse.json(createErrorResponse('Unexpected error'), { status: 500 });
  }
}
