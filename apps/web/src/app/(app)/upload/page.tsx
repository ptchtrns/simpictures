import { getSessionUser } from '@/services/auth/getSessionUser';
import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import UploadPage from '@/components/feature/upload/UploadPage';
import uploadLimit from '@/services/pictures/uploadLimit.service';
import { fetchPictures } from '@/services/pictures/getPictures.service';
import { NO_INDEX } from '@/lib/utils/pageMetadata';

export const metadata: Metadata = {
  robots: NO_INDEX,
  title: 'Upload',
};

const Page = async () => {
  const user = await getSessionUser();
  if (!user) redirect('/auth/');

  const [limit, { rows: drafts }] = await Promise.all([
    uploadLimit(user),
    fetchPictures({
      filter: { status: 'drafted', userId: user.id, sortBy: 'createdAt' },
      user,
    }),
  ]);

  return <UploadPage uploadData={{ uploadLimit: limit, drafts }} />;
};

export default Page;
