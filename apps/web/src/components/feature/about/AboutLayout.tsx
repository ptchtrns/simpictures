'use client';

import SidebarContent from '@/components/feature/sidebar/SidebarContent';
import SidebarMenu from '@/components/feature/sidebar/SidebarMenu';
import SidebarLayout from '@/components/feature/sidebar/SidebarLayout';
import {
  faBook,
  faCloud,
  faCode,
  faCommentDots,
  faCookie,
  faFileLines,
  faQuestion,
  faShieldHalved,
} from '@fortawesome/free-solid-svg-icons';
import { SidebarLink } from '@/components/feature/sidebar/SidebarButtons';
import { faPatreon, faTrello } from '@fortawesome/free-brands-svg-icons';
import Separator from '@/components/common/Separator';
import { ReactNode } from 'react';

const AboutLayout = ({ children }: { children: ReactNode }) => {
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
          <SidebarLink
            icon={faCode}
            href="/docs/api"
            text="Public API"
            isExternal={false}
          />
          <Separator className="my-1.5" />
          <SidebarLink
            icon={faPatreon}
            href="/support"
            text="Support the Project"
            isExternal={false}
          />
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
};

export default AboutLayout;
