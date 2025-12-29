import { NextRequest, NextResponse } from "next/server";
import getFullUnpublishedPictureData from "./getFullUnpublishedPictureData";
import { internal_checkAuth } from "@/lib/services/internalCheckAuth";
import CheckAuth from "@/types/CheckAuth";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const id = searchParams.get("id") as string;

    const user: CheckAuth | null = await internal_checkAuth();

    const fullPictureObject = await getFullUnpublishedPictureData(id, user);

    if(!fullPictureObject) {
      return NextResponse.json({ error: "Error fetching picture" }, { status: 404 });
    }

    const isModerator = user?.status === "moderator";
    const isOwner = user?.id === fullPictureObject?.user_id;
    const isRejected = fullPictureObject?.moderation_status === "rejected";

    if (isRejected && !isModerator && !isOwner) {
      return NextResponse.json({ error: "Error fetching picture" }, { status: 404 });
    }

    return NextResponse.json(fullPictureObject);
  } catch (error: unknown) {
    console.error(error);
    return NextResponse.json(
      { error: "Error fetching picture" },
      { status: 500 },
    );
  }
}
