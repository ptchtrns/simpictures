import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getConfig } from '@/lib/config';
import { safeCompare } from '@/lib/utils/safeCompare';
import { discordHighlightMessageSchema } from '@/schemas/discordBot.schema';
import { setPictureDiscordHighlightMessageId } from '@/services/discordBot/pictures.service';

export async function POST(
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

    const parsed = discordHighlightMessageSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { message: 'Invalid payload.' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    await setPictureDiscordHighlightMessageId(
      id,
      parsed.data.discordHighlightMessageId,
    );

    return NextResponse.json({} satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
