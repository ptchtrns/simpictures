import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import PictureList from '@/components/feature/picture/PictureList';
import { sessionUserIsModerator } from '@/lib/services/auth/authPredicates';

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
      filter={{ status: 'unscreened' }}
      originUrl="/moderation/submissions"
      overrrideListStyle="list"
    />
  );
}
