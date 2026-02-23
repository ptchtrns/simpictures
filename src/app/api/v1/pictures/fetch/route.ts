import { NextRequest, NextResponse } from "next/server";
import { getFullPictureData } from "@/lib/pictures/getPictureData";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);

  try {
    // Collect all `id` parameters
    const ids = searchParams.getAll("id").map(Number);

    // Validate IDs
    if (ids.some((id) => isNaN(id))) {
      return NextResponse.json(
        { error: "Invalid ID format. All IDs must be numbers." },
        { status: 400 },
      );
    }

    // Fetch picture data
    const fullPictureObject = await getFullPictureData(ids);

    return fullPictureObject
      ? NextResponse.json(fullPictureObject)
      : NextResponse.json({ error: "Picture not found" }, { status: 404 });
  } catch (error: unknown) {
    console.error("Error fetching picture data:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
