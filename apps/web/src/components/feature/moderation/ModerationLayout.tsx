'use client';

import { SidebarLink } from '@/components/feature/sidebar/SidebarButtons';
import SidebarLayout from '@/components/feature/sidebar/SidebarLayout';
import SidebarMenu from '@/components/feature/sidebar/SidebarMenu';
import SidebarContent from '@/components/feature/sidebar/SidebarContent';
import { useContext } from 'react';
import { AuthContext } from '@/components/layout/AuthWrapper';
import Separator from '@/components/common/Separator';
import {
  toolLinks,
  databaseLinks,
  externalServiceLinks,
  canSeeLink,
  HIGHLIGHTS_HREF,
  REPORTS_HREF,
} from '@/components/feature/moderation/moderationLinks';

const ModerationLayout = ({
  children,
  hasUnvotedHighlights,
  hasOpenReports,
}: {
  children: React.ReactNode;
  hasUnvotedHighlights: boolean;
  hasOpenReports: boolean;
}) => {
  const { user } = useContext(AuthContext);

  const visibleToolLinks = toolLinks.filter((link) => canSeeLink(link, user));
  const visibleDatabaseLinks = databaseLinks.filter((link) =>
    canSeeLink(link, user),
  );

  return (
    <SidebarLayout>
      <SidebarMenu ariaLabel="Moderation navigation">
        {visibleToolLinks.map((link) => (
          <SidebarLink
            key={link.href}
            {...link}
            dot={
              link.href === HIGHLIGHTS_HREF && hasUnvotedHighlights
                ? 'suggestions waiting for your vote'
                : link.href === REPORTS_HREF && hasOpenReports
                  ? 'open reports and requests'
                  : undefined
            }
          />
        ))}
        {visibleDatabaseLinks.length > 0 && (
          <>
            <Separator className="my-2" />
            {visibleDatabaseLinks.map((link) => (
              <SidebarLink key={link.href} {...link} />
            ))}
          </>
        )}
        <Separator className="my-2" />
        {externalServiceLinks.map((link) => (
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
