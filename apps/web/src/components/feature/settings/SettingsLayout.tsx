'use client';

import SidebarContent from '@/components/feature/sidebar/SidebarContent';
import SidebarMenu from '@/components/feature/sidebar/SidebarMenu';
import SidebarLayout from '@/components/feature/sidebar/SidebarLayout';
import {
  SidebarButton,
  SidebarLink,
} from '@/components/feature/sidebar/SidebarButtons';
import {
  faBell,
  faCircleInfo,
  faGear,
  faTicket,
  faUser,
} from '@fortawesome/free-solid-svg-icons';
import { usePathname } from 'next/navigation';
import { ReactNode, useState } from 'react';
import HelpModal from './HelpModal';

export default function SettingsLayout({ children }: { children: ReactNode }) {
  const [modal, setModal] = useState(false);
  const pathname = usePathname();
  const pageTitles: Record<string, string> = {
    '/settings/profile': 'Profile',
    '/settings/notifications': 'Notifications & Newsletter',
    '/settings/account': 'Account',
  };
  const currentPage = pageTitles[pathname] ?? 'Menu';
  return (
    <>
      <SidebarLayout>
        <SidebarMenu ariaLabel="Settings navigation">
          <SidebarLink
            icon={faUser}
            href="/settings/profile"
            text="Profile"
            isExternal={false}
          />
          <SidebarLink
            icon={faBell}
            href="/settings/notifications"
            text="Notifications"
            isExternal={false}
          />
          <SidebarLink
            icon={faGear}
            href="/settings/account"
            text="Account"
            isExternal={false}
          />
          <SidebarButton
            icon={faTicket}
            onClick={() => setModal(true)}
            text="Support"
          />
          <SidebarLink
            icon={faCircleInfo}
            href="/docs"
            text="Info"
            isExternal={false}
          />
        </SidebarMenu>
        <SidebarContent>{children}</SidebarContent>
      </SidebarLayout>
      <HelpModal open={modal} setOpen={setModal} />
    </>
  );
}
