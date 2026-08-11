'use client';

import { SidebarLink } from '@/components/feature/sidebar/SidebarButtons';
import SidebarLayout from '@/components/feature/sidebar/SidebarLayout';
import SidebarMenu from '@/components/feature/sidebar/SidebarMenu';
import SidebarContent from '@/components/feature/sidebar/SidebarContent';
import { useContext } from 'react';
import { AuthContext } from '@/components/layout/AuthWrapper';
import {
  sessionUserIsAdmin,
  sessionUserIsScreener,
} from '@/lib/utils/authPredicates';
import Separator from '@/components/common/Separator';
import {
  toolLinks,
  externalServiceLinks,
  externalResourceLinks,
} from '@/components/feature/moderation/moderationLinks';

const ModerationLayout = ({ children }: { children: React.ReactNode }) => {
  const { user } = useContext(AuthContext);

  const visibleToolLinks = toolLinks.filter((link) => {
    if (link.visibleTo === 'screener') return sessionUserIsScreener(user);
    if (link.visibleTo === 'admin') return sessionUserIsAdmin(user);
    return true;
  });

  return (
    <SidebarLayout>
      <SidebarMenu ariaLabel="Moderation navigation">
        {visibleToolLinks.map((link) => (
          <SidebarLink key={link.href} {...link} />
        ))}
        <Separator className="my-2" />
        {externalServiceLinks.map((link) => (
          <SidebarLink key={link.href} {...link} />
        ))}
        <Separator className="my-2" />
        {externalResourceLinks.map((link) => (
          <SidebarLink key={link.href} {...link} />
        ))}
      </SidebarMenu>
      <SidebarContent>
        <div className="w-full">{children}</div>
      </SidebarContent>
    </SidebarLayout>
  );
};

export default ModerationLayout;
