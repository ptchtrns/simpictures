import { Metadata } from 'next';
import { selectPatreonSupporters } from '@/db/queries/users';
import DisplaySupport from './DisplaySupport';

export const metadata: Metadata = {
  title: 'Support the project',
  description: 'Support SimPictures on Patreon and help keep it running.',
};

const Page = async () => {
  const supporters = await selectPatreonSupporters();
  return <DisplaySupport supporters={supporters} />;
};

export default Page;
