'use client';

import {
  faListCheck,
  faBook,
  faClockRotateLeft,
  faToolbox,
  faMedal,
  faUserShield,
  faScroll,
} from '@fortawesome/free-solid-svg-icons';
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { StyledVerticalMenuButtonLink } from '@/components/feature/sidebar/NavigationBar';
import MenuViewWrapper from '@/components/feature/sidebar/MenuViewWrapper';
import MenuViewList from '@/components/feature/sidebar/MenuViewList';
import MenuViewContent from '@/components/feature/sidebar/MenuViewContent';
import { usePathname } from 'next/navigation';

type ModerationLink = {
  href: string;
  text: string;
  icon: IconDefinition;
  isExternal: boolean;
};

const toolLinks: ModerationLink[] = [
  {
    icon: faListCheck,
    href: '/moderation/screen',
    text: 'Screen',
    isExternal: false,
  },
  {
    icon: faMedal,
    href: '/moderation/highlights',
    text: 'Highlights',
    isExternal: false,
  },
  {
    icon: faScroll,
    href: '/moderation/audit',
    text: 'Audit log',
    isExternal: false,
  },
  {
    icon: faUserShield,
    href: '/moderation/gdpr',
    text: 'GDPR export',
    isExternal: false,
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

const pageTitles: Record<string, string> = Object.fromEntries(
  toolLinks.map((link) => [link.href, link.text]),
);

export default function ModerationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const currentPage = pageTitles[pathname] ?? 'Menu';
  return (
    <MenuViewWrapper>
      <MenuViewList currentPage={currentPage} ariaLabel="Moderation navigation">
        <div className="mb-2 font-bold">Tools</div>
        {toolLinks.map((link) => (
          <StyledVerticalMenuButtonLink key={link.href} {...link} />
        ))}
        <div className="mt-4 mb-2 font-bold">External services</div>
        {externalServiceLinks.map((link) => (
          <StyledVerticalMenuButtonLink key={link.href} {...link} />
        ))}
        <div className="mt-4 mb-2 font-bold">External resources</div>
        {externalResourceLinks.map((link) => (
          <StyledVerticalMenuButtonLink key={link.href} {...link} />
        ))}
      </MenuViewList>
      <MenuViewContent>
        <div className="w-full">{children}</div>
      </MenuViewContent>
    </MenuViewWrapper>
  );
}
