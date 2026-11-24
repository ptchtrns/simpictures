import type { ReactNode } from 'react';
import DataLayout, { airlineTabs } from '@/components/feature/data/DataLayout';

const Layout = ({ children }: { children: ReactNode }) => (
  <DataLayout title="Airlines" tabs={airlineTabs}>
    {children}
  </DataLayout>
);

export default Layout;
