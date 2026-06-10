import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import { ingestProfileImage } from '@/services/settings/profileIngest.service';
import { getConfig } from '@/lib/config';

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
    if (!apiKey || apiKey !== config.INGEST_KEY) {
      return NextResponse.json(
        { message: 'Unauthorized' } satisfies ApiResponse,
        { status: 401 },
      );
    }

    const payload = await req.json();

    await ingestProfileImage(payload);

    return NextResponse.json({} satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
