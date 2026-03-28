import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import pool from '@/lib/db/pool';

export async function POST(req: Request) {
  try {
    let id: number | null = null;

    // Try to parse JSON body if it exists
    try {
      const body = await req.json();
      id = body?.id ?? null;
    } catch {
      // No body → default to null (mark all notifications)
      id = null;
    }

    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await pool.query(
      `UPDATE notifications 
       SET seen = NOW() 
       WHERE (id = $1 OR $1 IS NULL) AND user_id = $2`,
      [id, user.id],
    );

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Error marking notifications as read:', err);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 },
    );
  }
}
