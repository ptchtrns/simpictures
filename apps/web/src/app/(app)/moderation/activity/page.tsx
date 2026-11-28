import { notFound, redirect } from 'next/navigation';
import { Metadata } from 'next';
import { getSessionUser } from '@/services/auth/getSessionUser';
import {
  sessionUserCanReviewScreeners,
  sessionUserCanScreen,
} from '@/lib/utils/authPredicates';
import {
  parseActivityPeriod,
  screenerActivityHref,
} from '@/lib/utils/screenerActivity';
import { getActivityOverview } from '@/services/moderation/screenerActivity.service';
import ScreenerActivityOverview from '@/components/feature/moderation/activity/ScreenerActivityOverview';

export const metadata: Metadata = {
  title: 'Screener activity',
};

const Page = async ({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) => {
  const period = parseActivityPeriod((await searchParams).period);
  const user = await getSessionUser();
  if (!sessionUserCanReviewScreeners(user)) {
    // Screeners only see their own numbers
    if (sessionUserCanScreen(user))
      redirect(screenerActivityHref(user.username, period));
    redirect('/auth/');
  }

  const [error, data] = await getActivityOverview(period);
  if (error) notFound();

  return <ScreenerActivityOverview data={data} period={period} />;
};

export default Page;
