import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsModerator } from '@/lib/utils/authPredicates';
import { selectModeratorCount } from '@/db/queries/users';
import Highlights from '@/components/feature/moderation/Highlights';

export const metadata: Metadata = {
  title: 'Screening',
};

export default async function Page() {
  const user = await getSessionUser();
  if (!sessionUserIsModerator(user)) {
    // if no user and no username in url
    redirect('/auth/');
  }

  const totalModerators = await selectModeratorCount();

  return <Highlights totalModerators={totalModerators} />;
}
