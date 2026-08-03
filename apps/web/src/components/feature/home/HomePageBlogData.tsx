import { fetchBlogPostsHomePage } from '@/services/homePage.service';
import { HomePageBlog } from './HomePageBlog';

export const HomePageBlogData = async () => {
  const posts = await fetchBlogPostsHomePage();
  return <HomePageBlog data={posts ?? []} />;
};
