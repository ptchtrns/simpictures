import DisplaySupport from '@/components/feature/support/DisplaySupport';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Support the project',
  description: 'Support SimPictures on Patreon and help keep it running.',
};

const Page = () => {
  return <DisplaySupport />;
};

export default Page;
