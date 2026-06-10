import {
  fetchBlogPostsHomePage,
  fetchHighligtedPictures,
  fetchIvaoEvents,
  fetchVatsimEvents,
  fetchWhere2flyConditions,
} from '@/services/homePage.service';
import { NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';

export async function GET() {
  const [vatsim, ivao, where2Fly, posts, highlighted] =
    await Promise.allSettled([
      fetchVatsimEvents(),
      fetchIvaoEvents(),
      fetchWhere2flyConditions(),
      fetchBlogPostsHomePage(),
      fetchHighligtedPictures(),
    ]);

  return NextResponse.json({
    data: {
      vatsim: vatsim.status === 'fulfilled' ? vatsim.value : null,
      ivao: ivao.status === 'fulfilled' ? ivao.value : null,
      where_to_fly: where2Fly.status === 'fulfilled' ? where2Fly.value : null,
      posts: posts.status === 'fulfilled' ? posts.value : null,
      highlighted:
        highlighted.status === 'fulfilled' ? highlighted.value : null,
    },
  } satisfies ApiResponse);
}
