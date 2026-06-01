import PictureModalLayout from '@/components/feature/picture/PictureModalLayout';
import { ReactNode, Suspense } from 'react';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <PictureModalLayout>{children}</PictureModalLayout>
    </Suspense>
  );
}
