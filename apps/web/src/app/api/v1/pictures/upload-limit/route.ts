import { NextResponse } from 'next/server';
import uploadLimit from '@/lib/pictures/uploadLimit';

export async function GET() {
  const result = await uploadLimit();
  return NextResponse.json(result);
}
