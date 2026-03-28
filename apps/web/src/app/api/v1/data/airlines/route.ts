import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import pool from '@/lib/db/pool';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const q = searchParams.get('q') ?? '';

    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { error: 'Not authenticated.' },
        { status: 403 },
      );
    }

    if (user.status === 'banned' || user.status === 'unverified') {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const airlines = (
      await pool.query(
        `SELECT id, name FROM airlines WHERE name ILIKE '%' || $1 || '%' OR icao ILIKE '%' || $1 || '%' OR iata ILIKE '%' || $1 || '%' LIMIT 15`,
        [q],
      )
    ).rows;

    return NextResponse.json(airlines, { status: 200 });
  } catch (error: unknown) {
    console.error('Error fetching:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 },
    );
  }
}
