import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsStaff } from '@/lib/utils/authPredicates';
import {
  getPulledCategorization,
  getCategorizationCounts,
} from '@/services/categorization/pullCategorization.service';
import PullCategorization from '@/components/feature/moderation/PullCategorization';

export const metadata: Metadata = {
  title: 'Categorize',
};

const Page = async () => {
  const user = await getSessionUser();
  if (!sessionUserIsStaff(user)) {
    // if no user and no username in url
    redirect('/auth/');
  }

  const [, pulled] = await getPulledCategorization(user);
  const [, counts] = await getCategorizationCounts();

  return (
    <PullCategorization
      pulledUuid={pulled?.previewUuid ?? null}
      remainingCount={counts?.remaining ?? 0}
      claimedCount={counts?.claimed ?? 0}
    />
  );
};

export default Page;
