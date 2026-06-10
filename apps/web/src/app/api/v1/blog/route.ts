import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import { getBlogPosts } from '@/services/blog/blog.service';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const excludedUuid = searchParams.get('exclude') || '';

    const [, posts] = await getBlogPosts(excludedUuid);

    return NextResponse.json({ data: posts } satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
