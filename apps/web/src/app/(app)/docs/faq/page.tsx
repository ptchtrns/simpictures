import { Metadata } from 'next';
import FAQ from './FAQ';

export const metadata: Metadata = {
  title: 'FAQ',
  description: 'Frequently asked questions.',
};

const Page = async () => {
  return <FAQ />;
};

export default Page;
