import { getSessionUser } from '@/services/auth/getSessionUser';
import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import UploadPage from '@/components/feature/upload/UploadPage';

export const metadata: Metadata = {
  title: 'Upload',
};

const Page = async () => {
  const user = await getSessionUser();
  if (!user) redirect('/auth/');

  return <UploadPage />;
};

export default Page;
