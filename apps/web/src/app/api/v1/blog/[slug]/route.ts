import { NextRequest, NextResponse } from 'next/server';
import fetchBlogPost from '../../../../../repositories/blog/fetchBlogPost';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const result = await fetchBlogPost((await params).slug);
  return NextResponse.json({ ...result });
}
