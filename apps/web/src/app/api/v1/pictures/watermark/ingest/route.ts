import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { ingestWatermark } from '@/services/pictures/watermarkIngest.service';
import { getConfig } from '@/lib/config';
import { safeCompare } from '@/lib/utils/safeCompare';

export async function POST(req: NextRequest) {
  try {
    const [configError, config] = getConfig();
    if (configError) {
      return NextResponse.json(
        { message: 'Service misconfigured' } satisfies ApiResponse,
        { status: 503 },
      );
    }

    const apiKey = req.headers.get('x-api-key');
    if (!apiKey || !safeCompare(apiKey, config.INGEST_KEY)) {
      return NextResponse.json(
        { message: 'Unauthorized' } satisfies ApiResponse,
        { status: 401 },
      );
    }

    const payload = await req.json();

    const [error] = await ingestWatermark(payload);

    if (error) {
      switch (error.reason) {
        case 'PictureNotFound':
          return NextResponse.json(
            { message: 'Picture not found' } satisfies ApiResponse,
            { status: 404 },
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
