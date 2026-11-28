import { notFound, redirect } from 'next/navigation';
import { Metadata } from 'next';
import { getSessionUser } from '@/services/auth/getSessionUser';
import {
  sessionUserCanReviewScreeners,
  sessionUserCanViewScreenerActivity,
} from '@/lib/utils/authPredicates';
import { parseActivityPeriod } from '@/lib/utils/screenerActivity';
import { getScreenerActivity } from '@/services/moderation/screenerActivity.service';
import ScreenerActivityDetail from '@/components/feature/moderation/activity/ScreenerActivityDetail';

export const metadata: Metadata = {
  title: 'Screener activity',
};

const Page = async ({
  params,
  searchParams,
}: {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ period?: string }>;
}) => {
  const username = decodeURIComponent((await params).username);
  const period = parseActivityPeriod((await searchParams).period);
  const user = await getSessionUser();
  // Others only reach their own page, a missing user is not given away
  if (user?.username !== username && !sessionUserCanReviewScreeners(user))
    redirect('/auth/');

  const [error, data] = await getScreenerActivity(username, period);
  if (error) notFound();
  if (!sessionUserCanViewScreenerActivity(user, data.screener.id))
    redirect('/auth/');

  return (
    <ScreenerActivityDetail
      data={data}
      period={period}
      showOverviewLink={sessionUserCanReviewScreeners(user)}
    />
  );
};

export default Page;
