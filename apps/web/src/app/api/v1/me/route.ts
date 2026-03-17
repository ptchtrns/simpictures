import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    return NextResponse.json(await getSessionUser());
  } catch (error) {
    console.error('Error fetching current user data:', error);
    return NextResponse.json(
      { error: 'Error fetching current user data' },
      { status: 500 },
    );
  }
}
