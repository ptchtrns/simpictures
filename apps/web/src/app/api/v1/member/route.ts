import { NextRequest, NextResponse } from 'next/server';
import { getUserData } from './getUserData';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;

    const id = searchParams.get('id')
      ? Number(searchParams.get('id'))
      : undefined;
    if (id !== undefined && (!Number.isInteger(id) || id <= 0)) {
      return NextResponse.json(
        { error: "'id' must be a positive integer" },
        { status: 400 },
      );
    }

    const username = searchParams.get('username')?.trim();
    if (username !== undefined && username.length === 0) {
      return NextResponse.json(
        { error: "'username' cannot be empty" },
        { status: 400 },
      );
    }

    if (id === undefined && !username) {
      return NextResponse.json(
        { error: "Either 'id' or 'username' must be provided" },
        { status: 400 },
      );
    }

    const userObject = await getUserData({ id, username });
    return userObject
      ? NextResponse.json(userObject)
      : NextResponse.json(
          { error: 'Error fetching user data' },
          { status: 404 },
        );
  } catch (error: unknown) {
    console.error(error);
    return NextResponse.json(
      { error: 'Error fetching user data' },
      { status: 500 },
    );
  }
}
