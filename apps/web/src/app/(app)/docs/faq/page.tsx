import { Metadata } from 'next';
import FAQ from './FAQ';

export const metadata: Metadata = {
  title: 'FAQ',
  description: 'Frequently asked questions.',
};

export default async function Page() {
  return <FAQ />;
}
