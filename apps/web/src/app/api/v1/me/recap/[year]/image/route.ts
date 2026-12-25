import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { findRecapYear } from '@/lib/constants/recap';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { renderRecapImage } from '@/services/recapImage.service';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ year: string }> },
) {
  try {
    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { message: 'Not authenticated.' } satisfies ApiResponse,
        { status: 401 },
      );
    }

    const year = findRecapYear((await params).year);
    const image = year && (await renderRecapImage(year, user));

    if (!image) {
      return NextResponse.json(
        { message: 'Recap not found.' } satisfies ApiResponse,
        { status: 404 },
      );
    }

    return new NextResponse(image, {
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'private, no-store',
      },
    });
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
