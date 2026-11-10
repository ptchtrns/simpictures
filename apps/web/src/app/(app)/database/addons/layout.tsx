import type { ReactNode } from 'react';
import DatabaseLayout, {
  addonTabs,
} from '@/components/feature/database/DatabaseLayout';

const Layout = ({ children }: { children: ReactNode }) => (
  <DatabaseLayout title="Addons" tabs={addonTabs}>
    {children}
  </DatabaseLayout>
);

export default Layout;
