import { connection } from 'next/server';
import { fetchBlogPostsHomePage } from '@/services/homePage.service';
import { HomePageBlog } from './HomePageBlog';

export const HomePageBlogData = async () => {
  await connection();
  const posts = await fetchBlogPostsHomePage();
  return <HomePageBlog data={posts ?? []} />;
};
