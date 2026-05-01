import { NextResponse, NextRequest } from 'next/server';

export default async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;

  const maintenance = process.env.MAINTENANCE === 'TRUE';

  if (maintenance && path != '/maintenance') {
    return NextResponse.json(
      {
        message:
          'SimPictures is under maintenance. Please check a few minutes later.',
      },
      { status: 503 },
    );
  }

  if (!maintenance && path == '/maintenance')
    return NextResponse.redirect(new URL('/', request.url));

  const authHeader = request.headers.get('authorization');
  if (authHeader === `Bearer ${process.env.CRON_SECRET}`)
    return NextResponse.next();

  return NextResponse.next();
}

export const config = { matcher: '/:path*' };
