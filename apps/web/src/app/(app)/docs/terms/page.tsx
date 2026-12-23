import { Metadata } from 'next';
import DisplayTermsMarkdown from './DisplayTermsMarkdown';
import { pageMetadata } from '@/lib/utils/pageMetadata';

export const metadata: Metadata = pageMetadata({
  title: 'Terms of Service',
  description: 'Read the terms of service for using SimPictures.',
  path: '/docs/terms',
});

const Page = async () => {
  return <DisplayTermsMarkdown />;
};

export default Page;
