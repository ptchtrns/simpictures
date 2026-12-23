import BlogPage from '@/components/feature/blog/BlogPage';
import { getBlogPosts } from '@/services/blog/blog.service';
import { Metadata } from 'next';
import { pageMetadata } from '@/lib/utils/pageMetadata';

export const metadata: Metadata = pageMetadata({
  title: 'Blog',
  description:
    'News about SimPictures and articles about flight simulation and virtual photography.',
  path: '/blog',
});

const Page = async () => {
  const [, articles] = await getBlogPosts('');
  return <BlogPage articles={articles ?? []} />;
};

export default Page;
