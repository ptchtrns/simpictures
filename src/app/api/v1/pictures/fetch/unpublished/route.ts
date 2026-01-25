import { NextRequest, NextResponse } from "next/server";
import getFullUnpublishedPictureData from "./getFullUnpublishedPictureData";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const id = searchParams.getAll("id") as string[];

    const fullUnpublishedPictureObject = await getFullUnpublishedPictureData(id);

    if(!fullUnpublishedPictureObject) {
      return NextResponse.json({ error: "Error fetching picture" }, { status: 404 });
    }

    return NextResponse.json(fullUnpublishedPictureObject);
  } catch (error: unknown) {
    console.error(error);
    return NextResponse.json(
      { error: "Error fetching picture" },
      { status: 500 },
    );
  }
}
