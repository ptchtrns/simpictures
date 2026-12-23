import DisplayAboutMarkdown from '@/components/feature/about/DisplayAboutMarkdown';
import { Metadata } from 'next';
import { pageMetadata } from '@/lib/utils/pageMetadata';

export const metadata: Metadata = pageMetadata({
  title: 'About',
  description:
    'Learn more about SimPictures, the community for flight simulator screenshots, and the team behind it.',
  path: '/docs/about',
});

const Page = async () => {
  return <DisplayAboutMarkdown />;
};

export default Page;
