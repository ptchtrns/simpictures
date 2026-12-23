import type { Metadata } from 'next';
import SettingsLayout from '@/components/feature/settings/SettingsLayout';
import { NO_INDEX } from '@/lib/utils/pageMetadata';

export const metadata: Metadata = {
  robots: NO_INDEX,
  title: 'Settings',
};

const Layout = ({ children }: { children: React.ReactNode }) => {
  return <SettingsLayout>{children}</SettingsLayout>;
};

export default Layout;
