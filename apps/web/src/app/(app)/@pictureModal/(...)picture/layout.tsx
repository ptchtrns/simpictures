import PictureModalLayout from '@/components/feature/picture/PictureModalLayout';
import { ReactNode } from 'react';

export default function Layout({ children }: { children: ReactNode }) {
  return <PictureModalLayout>{children}</PictureModalLayout>;
}
