import PictureModalLayout from '@/components/feature/picture/PictureModalLayout';
import { ReactNode, Suspense } from 'react';

const Layout = ({ children }: { children: ReactNode }) => {
  return (
    <Suspense fallback={null}>
      <PictureModalLayout>{children}</PictureModalLayout>
    </Suspense>
  );
};

export default Layout;
