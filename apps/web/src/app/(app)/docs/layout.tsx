'use client';

import MenuViewContent from '@/components/feature/sidebar/MenuViewContent';
import MenuViewList from '@/components/feature/sidebar/MenuViewList';
import MenuViewWrapper from '@/components/feature/sidebar/MenuViewWrapper';
import { StyledVerticalMenuButtonLink } from '@/components/feature/sidebar/NavigationBar';
import {
  faBook,
  faCloud,
  faCookie,
  faFileLines,
  faQuestion,
  faShieldHalved,
} from '@fortawesome/free-solid-svg-icons';
import { usePathname } from 'next/navigation';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const pageTitles: Record<string, string> = {
    '/docs/about': 'About',
    '/docs/faq': 'FAQ',
    '/docs/guidelines': 'Guidelines',
    '/docs/privacy': 'Privacy Policy',
    '/docs/terms': 'Terms of Service',
    '/docs/cookies': 'Cookies',
  };
  const currentPage = pageTitles[pathname] ?? 'Menu';
  return (
    <div className="items-center">
      <MenuViewWrapper>
        <MenuViewList
          currentPage={currentPage}
          ariaLabel="Documentation navigation"
        >
          <StyledVerticalMenuButtonLink
            icon={faCloud}
            href="/docs/about"
            text="About"
            isExternal={false}
          />
          <StyledVerticalMenuButtonLink
            icon={faQuestion}
            href="/docs/faq"
            text="FAQ"
            isExternal={false}
          />
          <StyledVerticalMenuButtonLink
            icon={faBook}
            href="/docs/guidelines"
            text="Guidelines"
            isExternal={false}
          />
          <StyledVerticalMenuButtonLink
            icon={faFileLines}
            href="/docs/terms"
            text="Terms of Service"
            isExternal={false}
          />
          <StyledVerticalMenuButtonLink
            icon={faShieldHalved}
            href="/docs/privacy"
            text="Privacy Policy"
            isExternal={false}
          />
          <StyledVerticalMenuButtonLink
            icon={faCookie}
            href="/docs/cookies"
            text="Cookies"
            isExternal={false}
          />
        </MenuViewList>
        <MenuViewContent>{children}</MenuViewContent>
      </MenuViewWrapper>
    </div>
  );
}
