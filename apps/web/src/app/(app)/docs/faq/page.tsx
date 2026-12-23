import { Metadata } from 'next';
import FAQ from './FAQ';
import { pageMetadata } from '@/lib/utils/pageMetadata';

export const metadata: Metadata = pageMetadata({
  title: 'FAQ',
  description:
    'Answers to frequently asked questions about SimPictures, uploading pictures and screening.',
  path: '/docs/faq',
});

const Page = async () => {
  return <FAQ />;
};

export default Page;
