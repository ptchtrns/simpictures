import { sessionUserCanOpenModeration } from '@/lib/utils/authPredicates';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { Metadata } from 'next';
import { redirect } from 'next/navigation';
import ModerationHome from '@/components/feature/moderation/ModerationHome';

export const metadata: Metadata = {
  title: 'Moderation Panel',
};

const Page = async () => {
  const user = await getSessionUser();
  if (!sessionUserCanOpenModeration(user)) {
    // if no user and no username in url
    redirect('/auth/');
  }

  return <ModerationHome user={user} />;
};

export default Page;
