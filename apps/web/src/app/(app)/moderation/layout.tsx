import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import ModerationLayout from '@/components/feature/moderation/ModerationLayout';
import { Suspense } from 'react';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<LoadingAnimationCircle />}>
      <ModerationLayout>{children}</ModerationLayout>
    </Suspense>
  );
}
