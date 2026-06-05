import { getSessionUser } from '@/services/auth/getSessionUser';
import pool from '@/lib/db/pool';
import { NextRequest, NextResponse } from 'next/server';
import { sendDiscordMessage } from '@/services/discordSqs.service';

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ provider: string }> },
) {
  try {
    const user = await getSessionUser();
    if (!user)
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const { provider } = await params;

    const existing = await pool.query<{ provider_user_id: string }>(
      'DELETE FROM user_connections WHERE user_id = $1 AND provider = $2 RETURNING provider_user_id::text',
      [user.id, provider],
    );

    if (provider === 'discord' && existing.rows[0]?.provider_user_id) {
      await sendDiscordMessage({
        type: 'discord_disconnect',
        discordUserId: existing.rows[0].provider_user_id,
      });
    }

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error('Error disconnecting provider:', error);
    return NextResponse.json(
      { error: 'Error disconnecting provider.' },
      { status: 500 },
    );
  }
}
