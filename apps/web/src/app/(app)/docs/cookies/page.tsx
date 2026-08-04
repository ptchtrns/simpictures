import { Metadata } from 'next';
import DisplayCookiesMarkdown from './DisplayCookiesMarkdown';

export const metadata: Metadata = {
  title: 'Cookies',
  description:
    'Learn about our cookie policy and how we use cookies on SimPictures.',
};

const Page = async () => {
  return <DisplayCookiesMarkdown />;
};

export default Page;
