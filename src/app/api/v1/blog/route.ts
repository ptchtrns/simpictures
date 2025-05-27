import { NextRequest, NextResponse } from "next/server";
import fetchBlogPosts from "./fetchBlogPosts";

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const excludedUuid = searchParams.get("exclude") || "";
    const result = await fetchBlogPosts(excludedUuid);
    return NextResponse.json(
        [ ...result ]
    );
}