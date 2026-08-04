import BlogPage from '@/components/feature/blog/BlogPage';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Blog',
};

const Page = async () => {
  return <BlogPage />;
};

export default Page;
