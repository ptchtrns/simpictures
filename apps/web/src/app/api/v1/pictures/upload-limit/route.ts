import { NextResponse } from 'next/server';
import uploadLimit from '@/services/pictures/uploadLimit.service';

export async function GET() {
  const result = await uploadLimit();
  return NextResponse.json(result);
}
