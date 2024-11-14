import { NextRequest, NextResponse } from "next/server";
import getFullPictureData from "./getFullPictureData";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);

  try {
    const ident = searchParams.get("ident") as string;
    const fullPictureObject = await getFullPictureData(ident);
    return fullPictureObject
      ? NextResponse.json(fullPictureObject)
      : NextResponse.json({ error: "Error fetching picture" }, { status: 404 });
  } catch (error: unknown) {
    console.error(error);
    return NextResponse.json(
      { error: "Error fetching picture" },
      { status: 500 },
    );
  }
}
