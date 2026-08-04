'use client';

import SidebarContent from '@/components/feature/sidebar/SidebarContent';
import SidebarMenu from '@/components/feature/sidebar/SidebarMenu';
import SidebarLayout from '@/components/feature/sidebar/SidebarLayout';
import {
  faBook,
  faCloud,
  faCommentDots,
  faCookie,
  faFileLines,
  faQuestion,
  faShieldHalved,
} from '@fortawesome/free-solid-svg-icons';
import { usePathname } from 'next/navigation';
import { SidebarLink } from '@/components/feature/sidebar/SidebarButtons';
import { faTrello } from '@fortawesome/free-brands-svg-icons';
import Separator from '@/components/common/Separator';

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
      <SidebarLayout>
        <SidebarMenu ariaLabel="Documentation navigation">
          <SidebarLink
            icon={faCloud}
            href="/docs/about"
            text="About"
            isExternal={false}
          />
          <SidebarLink
            icon={faQuestion}
            href="/docs/faq"
            text="FAQ"
            isExternal={false}
          />
          <SidebarLink
            icon={faBook}
            href="/docs/guidelines"
            text="Guidelines"
            isExternal={false}
          />
          <SidebarLink
            icon={faFileLines}
            href="/docs/terms"
            text="Terms of Service"
            isExternal={false}
          />
          <SidebarLink
            icon={faShieldHalved}
            href="/docs/privacy"
            text="Privacy Policy"
            isExternal={false}
          />
          <SidebarLink
            icon={faCookie}
            href="/docs/cookies"
            text="Cookies"
            isExternal={false}
          />
          <Separator className="my-1.5" />
          <SidebarLink
            icon={faTrello}
            href={process.env.NEXT_PUBLIC_TRELLO_ROADMAP_URL ?? ''}
            text="Roadmap"
            isExternal={true}
          />
          <SidebarLink
            icon={faCommentDots}
            href={process.env.NEXT_PUBLIC_FEEDBACK_FORM_URL ?? ''}
            text="Feedback"
            isExternal={true}
          />
        </SidebarMenu>
        <SidebarContent>{children}</SidebarContent>
      </SidebarLayout>
    </div>
  );
}
