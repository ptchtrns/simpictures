import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import { getSessionUser } from '@/services/auth/getSessionUser';
import PictureList from '@/components/feature/picture/PictureList';
import { sessionUserIsModerator } from '@/lib/utils/authPredicates';

export const metadata: Metadata = {
  title: 'Submissions',
};

export default async function Page() {
  const user = await getSessionUser();
  if (!sessionUserIsModerator(user)) {
    // if no user and no username in url
    redirect('/auth/');
  }

  return (
    <PictureList
      filter={{ status: 'queued' }}
      originUrl="/moderation/submissions"
      overrrideListStyle="list"
    />
  );
}
