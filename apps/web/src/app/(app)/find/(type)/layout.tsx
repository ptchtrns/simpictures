import type { Metadata } from 'next';
import FindLayout from '@/components/feature/find/FindLayout';
import { ReactNode } from 'react';
import { NO_INDEX } from '@/lib/utils/pageMetadata';

export const metadata: Metadata = {
  robots: NO_INDEX,
};

const Layout = ({ children }: { children: ReactNode }) => {
  return <FindLayout>{children}</FindLayout>;
};

export default Layout;
