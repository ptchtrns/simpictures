import { NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';

export async function POST() {
  return NextResponse.json({} satisfies ApiResponse);
}
