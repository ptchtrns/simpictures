import DisplaySupport from '@/components/feature/support/DisplaySupport';
import { Metadata } from 'next';
import { pageMetadata } from '@/lib/utils/pageMetadata';

export const metadata: Metadata = pageMetadata({
  title: 'Support the project',
  description: 'Support SimPictures on Patreon and help keep it running.',
  path: '/support',
});

const Page = () => {
  return <DisplaySupport />;
};

export default Page;
