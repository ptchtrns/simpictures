import { NextRequest, NextResponse } from "next/server";
import getFullUnpublishedPictureData from "./getFullUnpublishedPictureData";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const ident = searchParams.get("ident") as string;

    const fullPictureObject = await getFullUnpublishedPictureData(ident);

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
