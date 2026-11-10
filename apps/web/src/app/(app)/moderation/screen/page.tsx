import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import { getSessionUser } from '@/services/auth/getSessionUser';
import {
  sessionUserCanScreen,
  sessionUserIsSeniorScreener,
} from '@/lib/utils/authPredicates';
import { fetchPictureListPage } from '@/services/pictures/getPictures.service';
import {
  getPulledSubmission,
  getPulledEscalatedSubmission,
  getPulledCustomFieldSubmission,
  getSubmissionQueueCounts,
  getScreenerVotesPage,
} from '@/services/submissions/pullSubmission.service';
import Pull from '@/components/feature/moderation/Pull';

export const metadata: Metadata = {
  title: 'Screening',
};

const Page = async () => {
  const user = await getSessionUser();
  if (!sessionUserCanScreen(user)) {
    // if no user and no username in url
    redirect('/auth/');
  }

  const [, pulled] = await getPulledSubmission(user);
  const [, pulledEscalated] = await getPulledEscalatedSubmission(user);
  const [, pulledCustomFields] = await getPulledCustomFieldSubmission(user);
  const [, counts] = await getSubmissionQueueCounts(user);
  // Not awaited, the first pages stream in after the rest of the page
  const votesInitialData = getScreenerVotesPage(user);
  const queueInitialData = sessionUserIsSeniorScreener(user)
    ? fetchPictureListPage({ status: 'queued' })
    : undefined;

  return (
    <Pull
      pulledUuid={
        pulled?.previewUuid ??
        pulledEscalated?.previewUuid ??
        pulledCustomFields?.previewUuid ??
        null
      }
      queuedCount={counts?.queued ?? 0}
      processingCount={counts?.processing ?? 0}
      acceptedCount={counts?.accepted ?? 0}
      rejectedCount={counts?.rejected ?? 0}
      escalatedCount={counts?.escalated ?? 0}
      awaitingSecondOpinionCount={counts?.awaitingSecondOpinion ?? 0}
      availableForScreenerCount={counts?.availableForScreener ?? 0}
      customFieldQueueCount={counts?.customFields ?? 0}
      votesInitialData={votesInitialData}
      queueInitialData={queueInitialData}
    />
  );
};

export default Page;
