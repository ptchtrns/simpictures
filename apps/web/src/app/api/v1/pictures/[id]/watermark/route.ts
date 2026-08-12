import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { watermarkConfigSchema } from '@/schemas/watermark.schema';
import { applyWatermark } from '@/services/pictures/watermark.service';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const id = Number((await params).id);

    if (!id || isNaN(id)) {
      return NextResponse.json(
        { message: 'Invalid picture ID.' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { message: 'Unauthorized.' } satisfies ApiResponse,
        { status: 401 },
      );
    }

    const parsed = watermarkConfigSchema.safeParse(await req.json());

    if (!parsed.success) {
      return NextResponse.json(
        { message: 'Invalid watermark config.' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const [error] = await applyWatermark(id, parsed.data, user);

    if (error) {
      switch (error.reason) {
        case 'PictureNotFound':
          return NextResponse.json(
            { message: 'Picture not found.' } satisfies ApiResponse,
            { status: 404 },
          );
        case 'Forbidden':
          return NextResponse.json(
            { message: 'Forbidden.' } satisfies ApiResponse,
            { status: 403 },
          );
        case 'AlreadyWatermarked':
          return NextResponse.json(
            {
              message: 'Picture is already watermarked.',
            } satisfies ApiResponse,
            { status: 409 },
          );
        case 'NotEditable':
          return NextResponse.json(
            {
              message: 'Only a draft can be watermarked.',
            } satisfies ApiResponse,
            { status: 409 },
          );
        case 'Config':
          return NextResponse.json(
            { message: 'Service misconfigured.' } satisfies ApiResponse,
            { status: 503 },
          );
        default:
          return NextResponse.json(
            { message: 'Unexpected error' } satisfies ApiResponse,
            { status: 500 },
          );
      }
    }

    return NextResponse.json({} satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
