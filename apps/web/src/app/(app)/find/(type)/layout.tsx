import FindLayout from '@/components/feature/find/FindLayout';
import { ReactNode } from 'react';

const Layout = ({ children }: { children: ReactNode }) => {
  return <FindLayout>{children}</FindLayout>;
};

export default Layout;
