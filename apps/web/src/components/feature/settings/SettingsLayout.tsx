'use client';

import MenuViewContent from '@/components/feature/sidebar/MenuViewContent';
import MenuViewList from '@/components/feature/sidebar/MenuViewList';
import MenuViewWrapper from '@/components/feature/sidebar/MenuViewWrapper';
import {
  StyledVerticalMenuButton,
  StyledVerticalMenuButtonLink,
} from '@/components/feature/sidebar/NavigationBar';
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
      <MenuViewWrapper>
        <MenuViewList currentPage={currentPage} ariaLabel="Settings navigation">
          <StyledVerticalMenuButtonLink
            icon={faUser}
            href="/settings/profile"
            text="Profile"
            isExternal={false}
          />
          <StyledVerticalMenuButtonLink
            icon={faBell}
            href="/settings/notifications"
            text="Notifications & Newsletter"
            isExternal={false}
          />
          <StyledVerticalMenuButtonLink
            icon={faGear}
            href="/settings/account"
            text="Account"
            isExternal={false}
          />
          <StyledVerticalMenuButton
            icon={faTicket}
            onClick={() => setModal(true)}
            text="Support"
          />
          <StyledVerticalMenuButtonLink
            icon={faCircleInfo}
            href="/docs"
            text="Info"
            isExternal={false}
          />
        </MenuViewList>
        <MenuViewContent>{children}</MenuViewContent>
      </MenuViewWrapper>
      <HelpModal open={modal} setOpen={setModal} />
    </>
  );
}
