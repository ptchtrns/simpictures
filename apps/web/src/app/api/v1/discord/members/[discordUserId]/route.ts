import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getConfig } from '@/lib/config';
import { safeCompare } from '@/lib/utils/safeCompare';
import { getConnectedUsername } from '@/services/discordBot/members.service';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ discordUserId: string }> },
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

    const { discordUserId } = await params;
    const username = await getConnectedUsername(discordUserId);

    return NextResponse.json({ data: { username } } satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
