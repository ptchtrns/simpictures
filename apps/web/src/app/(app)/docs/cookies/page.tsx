import { Metadata } from 'next';
import DisplayCookiesMarkdown from './DisplayCookiesMarkdown';
import { pageMetadata } from '@/lib/utils/pageMetadata';

export const metadata: Metadata = pageMetadata({
  title: 'Cookies',
  description:
    'Learn about our cookie policy and how we use cookies on SimPictures.',
  path: '/docs/cookies',
});

const Page = async () => {
  return <DisplayCookiesMarkdown />;
};

export default Page;
