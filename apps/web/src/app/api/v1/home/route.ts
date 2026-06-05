import {
  fetchBlogPostsHomePage,
  fetchHighligtedPictures,
  fetchIvaoEvents,
  fetchVatsimEvents,
  fetchWhere2flyConditions,
} from '@/services/homePage.service';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const [vatsim, ivao, where2Fly, posts, highlighted] = await Promise.all([
      fetchVatsimEvents(),
      fetchIvaoEvents(),
      fetchWhere2flyConditions(),
      fetchBlogPostsHomePage(),
      fetchHighligtedPictures(),
    ]);

    const data = {
      vatsim,
      ivao,
      where_to_fly: where2Fly,
      highlighted,
      posts,
    };

    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching home page data:', error);
    return NextResponse.json(
      { error: 'Error fetching home page data' },
      { status: 500 },
    );
  }
}
