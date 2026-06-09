import { NextResponse } from 'next/server';
import { getSessionUser } from '@/services/auth/getSessionUser';
import pool from '@/lib/db/pool';
import { ApiResponse } from '@/app/types/response';

export async function POST() {
  const user = await getSessionUser();

  if (!user) {
    return new NextResponse(null, { status: 204 });
  }

  await pool.query(`UPDATE users SET changelog_viewed = TRUE WHERE id = $1`, [
    user.id,
  ]);

  return NextResponse.json({} satisfies ApiResponse);
}
