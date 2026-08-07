'use client';

import {
  faHome,
  faListCheck,
  faBook,
  faClockRotateLeft,
  faToolbox,
  faMedal,
  faUserShield,
  faScroll,
  faTags,
} from '@fortawesome/free-solid-svg-icons';
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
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

type ModerationLink = {
  href: string;
  text: string;
  icon: IconDefinition;
  isExternal: boolean;
  /* Omitted for links every staff member may open. */
  visibleTo?: 'screener' | 'admin';
  exact?: boolean;
};

const toolLinks: ModerationLink[] = [
  {
    icon: faHome,
    href: '/moderation',
    text: 'Home',
    isExternal: false,
    visibleTo: 'screener',
    exact: true,
  },
  {
    icon: faListCheck,
    href: '/moderation/screen',
    text: 'Screen',
    isExternal: false,
    visibleTo: 'screener',
  },
  {
    icon: faMedal,
    href: '/moderation/highlights',
    text: 'Highlights',
    isExternal: false,
  },
  /* Temporary: backfills the category/subcategory pair on pictures published
   * before categories existed. Remove with the tool once the backlog clears. */
  {
    icon: faTags,
    href: '/moderation/categorize',
    text: 'Categorize',
    isExternal: false,
  },
  {
    icon: faScroll,
    href: '/moderation/audit',
    text: 'Audit log',
    isExternal: false,
    visibleTo: 'admin',
  },
  {
    icon: faUserShield,
    href: '/moderation/gdpr',
    text: 'GDPR export',
    isExternal: false,
    visibleTo: 'admin',
  },
];

const externalServiceLinks: ModerationLink[] = [
  {
    href: 'https://app.appsmith.com/app/simpictures/dashboard-67a18669944aad43d16e89c5',
    text: 'Appsmith',
    icon: faToolbox,
    isExternal: true,
  },
  {
    href: 'https://www.notion.so/cf5aa01ccd91468e85533b37fd46f8a4',
    text: 'Notion',
    icon: faBook,
    isExternal: true,
  },
];

const externalResourceLinks: ModerationLink[] = [
  {
    href: 'https://www.airfleets.net/flightlog/search.htm',
    text: 'Airfleets Flightlog',
    icon: faClockRotateLeft,
    isExternal: true,
  },
];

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
