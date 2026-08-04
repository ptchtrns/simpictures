import { Metadata } from 'next';
import DisplayAboutMarkdown from './DisplayAboutMarkdown';

export const metadata: Metadata = {
  title: 'About',
  description: 'Learn more about SimPictures',
};

const Page = async () => {
  return <DisplayAboutMarkdown />;
};

export default Page;
