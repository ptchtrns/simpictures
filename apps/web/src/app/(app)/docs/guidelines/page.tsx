import { Metadata } from 'next';
import DisplayGuidelinesMarkdown from './DisplayGuidelinesMarkdown';
import { pageMetadata } from '@/lib/utils/pageMetadata';

export const metadata: Metadata = pageMetadata({
  title: 'Guidelines',
  description:
    'Explore the standards and best practices for participation in the SimPictures community.',
  path: '/docs/guidelines',
});

const Page = async () => {
  return <DisplayGuidelinesMarkdown />;
};

export default Page;
