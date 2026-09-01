import DisplayAboutMarkdown from '@/components/feature/about/DisplayAboutMarkdown';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About',
  description: 'Learn more about SimPictures',
};

const Page = async () => {
  return <DisplayAboutMarkdown />;
};

export default Page;
