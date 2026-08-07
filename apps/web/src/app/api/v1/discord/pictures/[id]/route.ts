import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getConfig } from '@/lib/config';
import { safeCompare } from '@/lib/utils/safeCompare';
import { getPictureDetailsForDiscordBot } from '@/services/discordBot/pictures.service';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const [configError, config] = getConfig();
    if (configError) {
      return NextResponse.json(
        { message: 'Service misconfigured' } satisfies ApiResponse,
        { status: 503 },
      );
    }

    const apiKey = req.headers.get('x-api-key');
    if (!apiKey || !safeCompare(apiKey, config.DISCORD_BOT_API_KEY)) {
      return NextResponse.json(
        { message: 'Unauthorized' } satisfies ApiResponse,
        { status: 401 },
      );
    }

    const id = Number((await params).id);
    if (!id || isNaN(id)) {
      return NextResponse.json(
        { message: 'Invalid ID.' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const [error, data] = await getPictureDetailsForDiscordBot(id);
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

    return NextResponse.json({ data } satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
