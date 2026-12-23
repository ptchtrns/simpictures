import { Metadata } from 'next';
import DisplayPrivacyMarkdown from './DisplayPrivacyMarkdown';
import { pageMetadata } from '@/lib/utils/pageMetadata';

export const metadata: Metadata = pageMetadata({
  title: 'Privacy Policy',
  description: 'Understand how your data is collected and used on SimPictures.',
  path: '/docs/privacy',
});

const Page = async () => {
  return <DisplayPrivacyMarkdown />;
};

export default Page;
