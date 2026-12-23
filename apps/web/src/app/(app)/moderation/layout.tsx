import type { Metadata } from 'next';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import ModerationLayout from '@/components/feature/moderation/ModerationLayout';
import { getSessionUser } from '@/services/auth/getSessionUser';
import {
  sessionUserIsAdmin,
  sessionUserIsStaff,
} from '@/lib/utils/authPredicates';
import { selectHasUnvotedHighlights } from '@/db/queries/highlightVotes';
import { selectHasOpenReports } from '@/db/queries/reports';
import { Suspense } from 'react';
import { NO_INDEX } from '@/lib/utils/pageMetadata';

export const metadata: Metadata = {
  robots: NO_INDEX,
};

const ModerationShell = async ({ children }: { children: React.ReactNode }) => {
  const user = await getSessionUser();
  const [hasUnvotedHighlights, hasOpenReports] = await Promise.all([
    sessionUserIsStaff(user) && selectHasUnvotedHighlights(user.id),
    sessionUserIsAdmin(user) && selectHasOpenReports(),
  ]);

  return (
    <ModerationLayout
      hasUnvotedHighlights={hasUnvotedHighlights}
      hasOpenReports={hasOpenReports}
    >
      {children}
    </ModerationLayout>
  );
};

const RootLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <Suspense fallback={<LoadingAnimationCircle />}>
      <ModerationShell>{children}</ModerationShell>
    </Suspense>
  );
};

export default RootLayout;
