import { Metadata } from 'next';
import DisplayPrivacyMarkdown from './DisplayPrivacyMarkdown';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'Understand how your data is collected and used on SimPictures.',
};

const Page = async () => {
  return <DisplayPrivacyMarkdown />;
};

export default Page;
