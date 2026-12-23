import { Metadata } from 'next';
import { buildPublicApiSpec } from '@/services/publicApi/openapi.service';
import DisplayApiMarkdown from './DisplayApiMarkdown';
import { pageMetadata } from '@/lib/utils/pageMetadata';

export const metadata: Metadata = pageMetadata({
  title: 'Public API',
  description:
    'Show published SimPictures pictures of an aircraft on your website, app or bot.',
  path: '/docs/api',
});

const Page = async () => {
  return <DisplayApiMarkdown spec={buildPublicApiSpec()} />;
};

export default Page;
