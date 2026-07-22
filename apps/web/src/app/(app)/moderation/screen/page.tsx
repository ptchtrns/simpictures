import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsModerator } from '@/lib/utils/authPredicates';
import {
  getPulledSubmission,
  getPulledEscalatedSubmission,
  getSubmissionQueueCounts,
} from '@/services/submissions/pullSubmission.service';
import Pull from '@/components/feature/moderation/Pull';

export const metadata: Metadata = {
  title: 'Screening',
};

export default async function Page() {
  const user = await getSessionUser();
  if (!sessionUserIsModerator(user)) {
    // if no user and no username in url
    redirect('/auth/');
  }

  const [, pulled] = await getPulledSubmission(user);
  const [, pulledEscalated] = await getPulledEscalatedSubmission(user);
  const [, counts] = await getSubmissionQueueCounts();

  return (
    <Pull
      pulledUuid={pulled?.previewUuid ?? pulledEscalated?.previewUuid ?? null}
      queuedCount={counts?.queued ?? 0}
      processingCount={counts?.processing ?? 0}
      acceptedCount={counts?.accepted ?? 0}
      rejectedCount={counts?.rejected ?? 0}
      escalatedCount={counts?.escalated ?? 0}
    />
  );
}
