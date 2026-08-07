import { NextResponse, NextRequest } from 'next/server';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/*
 * CSRF guard. Browsers set Origin on every state-changing request; a write
 * whose Origin does not match the host it arrived on is rejected. Requests
 * without Origin (lambdas, the Discord bot — API-key authed) pass.
 */
function crossOriginWrite(request: NextRequest): boolean {
  const origin = request.headers.get('origin');
  if (SAFE_METHODS.has(request.method) || !origin) return false;

  const host =
    request.headers.get('x-forwarded-host') ?? request.headers.get('host');

  try {
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
}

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

  if (crossOriginWrite(request))
    return NextResponse.json({ message: 'Invalid origin' }, { status: 403 });

  return NextResponse.next();
}

export const config = { matcher: '/:path*' };
