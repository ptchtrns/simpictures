import BlogPage from '@/components/feature/blog/BlogPage';
import { getBlogPosts } from '@/services/blog/blog.service';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Blog',
};

const Page = async () => {
  const [, articles] = await getBlogPosts('');
  return <BlogPage articles={articles ?? []} />;
};

export default Page;
