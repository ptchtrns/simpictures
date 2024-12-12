import { NextRequest, NextResponse } from "next/server";
import { getUserData } from "./getUserData";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);

  try {
    const id = searchParams.get("id") as string;
    const type = searchParams.get("type") as string;
    const userObject = await getUserData(id, type);
    return userObject
      ? NextResponse.json(userObject)
      : NextResponse.json(
          { error: "Error fetching user data" },
          { status: 404 },
        );
  } catch (error: unknown) {
    console.error(error);
    return NextResponse.json(
      { error: "Error fetching user data" },
      { status: 500 },
    );
  }
}
