import type { ReactNode } from 'react';
import DatabaseLayout, {
  airlineTabs,
} from '@/components/feature/database/DatabaseLayout';

const Layout = ({ children }: { children: ReactNode }) => (
  <DatabaseLayout title="Airlines" tabs={airlineTabs}>
    {children}
  </DatabaseLayout>
);

export default Layout;
