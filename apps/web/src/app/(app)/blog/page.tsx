import { Metadata } from 'next';

import BlogPage from '../../../components/feature/blog/BlogPage';

export const metadata: Metadata = {
  title: 'Blog',
};

// force-dynamic was disabled here for nextjs 16 update

const Page = async () => {
  return <BlogPage />;
};

export default Page;
