import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import pool from '@/lib/db/pool';
import { NextRequest, NextResponse } from 'next/server';

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ provider: string }> },
) {
  try {
    const user = await getSessionUser();
    if (!user)
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const { provider } = await params;

    await pool.query(
      'DELETE FROM user_connections WHERE user_id = $1 AND provider = $2',
      [user.id, provider],
    );

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error('Error disconnecting provider:', error);
    return NextResponse.json(
      { error: 'Error disconnecting provider.' },
      { status: 500 },
    );
  }
}
