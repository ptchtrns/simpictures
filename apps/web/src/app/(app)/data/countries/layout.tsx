import type { ReactNode } from 'react';
import DataLayout from '@/components/feature/data/DataLayout';

const Layout = ({ children }: { children: ReactNode }) => (
  <DataLayout title="Countries">{children}</DataLayout>
);

export default Layout;
