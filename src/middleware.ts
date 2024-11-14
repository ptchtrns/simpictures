import { get } from "@vercel/edge-config";
import { cookies } from "next/headers";
import { NextResponse, NextRequest } from "next/server";

const requestCounts = new Map<string, number>();

export default async function testing(request: NextRequest) {
  const isTesting = process.env.TESTING === "TRUE";

  const path = request.nextUrl.pathname;

  const maintenance = process.env.MAINTENANCE === "TRUE";

  if (maintenance && path != "/maintenance") {
    return NextResponse.json(
      {
        message:
          "SimPictures is under maintenance. Please check a few minutes later.",
      },
      { status: 503 },
    );
  }

  if (!maintenance && path == "/maintenance")
    return NextResponse.redirect(new URL("/", request.url));

  if (!isTesting || path === "/testing") return NextResponse.next();

  const cookieStore = await cookies();
  const token = cookieStore.get("testing_token")?.value;

  if (!token) return NextResponse.redirect(new URL("/testing", request.url));

  const tokens = (await get("tokens")) as [string];

  if (!tokens.includes(token))
    return NextResponse.redirect(new URL("/testing", request.url));

  const count = requestCounts.get(token) || 0;
  requestCounts.set(token, count + 1);
  if (count % 50 === 0)
    console.log(`Token ${token} has made ${count} requests`);

  /*   const response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  response.headers.set('x-current-path', request.nextUrl.pathname); */

  return NextResponse.next();
}

export const config = { matcher: "/:path*" };
