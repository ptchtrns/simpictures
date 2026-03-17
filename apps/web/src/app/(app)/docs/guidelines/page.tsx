import { Metadata } from 'next';
import DisplayGuidelinesMarkdown from './DisplayGuidelinesMarkdown';

export const metadata: Metadata = {
  title: 'Guidelines',
  description:
    'Explore the standards and best practices for participation in the SimPictures community.',
};

export default async function Page() {
  return <DisplayGuidelinesMarkdown />;
}
