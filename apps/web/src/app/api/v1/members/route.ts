import { NextRequest, NextResponse } from 'next/server';

import pgConnect from '@/lib/db/pgConnect';

export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const q = searchParams.get('q');
    const limit = Number(searchParams.get('limit')) || 10;
    if (!q) return NextResponse.json([]);
    const client = await pgConnect();
    const res = await client.query(
      `
      SELECT username, pfp, pfp_preview_hash, pfp_storage_version, quick_bio, created_at
      FROM users
      WHERE username ILIKE '%' || $1 || '%' AND status <> 'banned'
      ORDER BY username
      LIMIT $2
      `,
      [q, limit],
    );
    return NextResponse.json(res.rows);
  } catch (error) {
    console.error('Error fetching comments:', error);
    return NextResponse.json(
      { error: 'Error fetching comments' },
      { status: 500 },
    );
  }
}
