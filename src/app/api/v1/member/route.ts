import { NextResponse } from "next/server";
import { getUserData } from "./getUserData";
import { internal_checkAuth } from "@/lib/internalCheckAuth";

// get user data ONLY for user own account
export async function GET() {
  try {
    const user = await internal_checkAuth();
    if (!user)
      return NextResponse.json(
        { error: "Error fetching user data" },
        { status: 401 },
      );
    const userObject = await getUserData(user.id, "id");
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
