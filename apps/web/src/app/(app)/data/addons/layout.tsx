import type { ReactNode } from 'react';
import DataLayout, { addonTabs } from '@/components/feature/data/DataLayout';

const Layout = ({ children }: { children: ReactNode }) => (
  <DataLayout title="Addons" tabs={addonTabs}>
    {children}
  </DataLayout>
);

export default Layout;
