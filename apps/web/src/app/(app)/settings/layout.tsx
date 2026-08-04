import type { Metadata } from 'next';
import SettingsLayout from '@/components/feature/settings/SettingsLayout';

export const metadata: Metadata = {
  title: 'Settings',
};

const Layout = ({ children }: { children: React.ReactNode }) => {
  return <SettingsLayout>{children}</SettingsLayout>;
};

export default Layout;
