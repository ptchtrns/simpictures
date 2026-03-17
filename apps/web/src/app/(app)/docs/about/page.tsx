import { Metadata } from 'next';
import DisplayAboutMarkdown from './DisplayAboutMarkdown';

export const metadata: Metadata = {
  title: 'About',
  description: 'Learn more about SimPictures',
};

export default async function Page() {
  return <DisplayAboutMarkdown />;
}
