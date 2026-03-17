import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import UploadForm from '@/components/feature/upload/Form';
import { redirect } from 'next/navigation';
import { Metadata } from 'next';

// force-dynamic was disabled here for nextjs 16 update

export const maxDuration = 30;

export const metadata: Metadata = {
  title: 'Upload',
};

const Page = async () => {
  const user = await getSessionUser();
  if (!user) redirect('/auth/');

  return <UploadForm />;
};

export default Page;
