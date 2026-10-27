import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import ModerationLayout from '@/components/feature/moderation/ModerationLayout';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsStaff } from '@/lib/utils/authPredicates';
import { selectHasUnvotedHighlights } from '@/db/queries/highlightVotes';
import { Suspense } from 'react';

const ModerationShell = async ({ children }: { children: React.ReactNode }) => {
  const user = await getSessionUser();
  const hasUnvotedHighlights =
    sessionUserIsStaff(user) && (await selectHasUnvotedHighlights(user.id));

  return (
    <ModerationLayout hasUnvotedHighlights={hasUnvotedHighlights}>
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
