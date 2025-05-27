import { internal_checkAuth } from "@/lib/internalCheckAuth";
import { NextResponse } from "next/server";

export const revalidate = 300;

export async function GET() {
  try {
    return NextResponse.json(await internal_checkAuth());
  } catch (error) {
    console.error("Error fetching current user data:", error);
    return NextResponse.json(
      { error: "Error fetching current user data" },
      { status: 500 },
    );
  }
}
