import {
  faHome,
  faListCheck,
  faBook,
  faMedal,
  faScroll,
  faMagnifyingGlass,
  faBuilding,
  faCode,
  faPuzzlePiece,
  faLayerGroup,
  faFlag,
  faChartColumn,
} from '@fortawesome/free-solid-svg-icons';
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
  sessionUserIsAdmin,
  sessionUserIsDatabaseManager,
  sessionUserIsScreener,
  sessionUserIsSeniorScreener,
} from '@/lib/utils/authPredicates';
import type { SessionUserRow } from '@/db/queries/sessions';

type ModerationRole =
  'screener' | 'senior_screener' | 'database_manager' | 'admin';

export type ModerationLink = {
  href: string;
  text: string;
  icon: IconDefinition;
  isExternal: boolean;
  /*
   * Holding any one of these roles is enough. Omitted for links everyone in
   * the panel may open.
   */
  visibleTo?: ModerationRole[];
  exact?: boolean;
};

const roleChecks: Record<
  ModerationRole,
  (user: SessionUserRow | null | undefined) => boolean
> = {
  screener: sessionUserIsScreener,
  senior_screener: sessionUserIsSeniorScreener,
  database_manager: sessionUserIsDatabaseManager,
  admin: sessionUserIsAdmin,
};

export const canSeeLink = (
  link: ModerationLink,
  user: SessionUserRow | null | undefined,
) => !link.visibleTo || link.visibleTo.some((role) => roleChecks[role](user));

export const HIGHLIGHTS_HREF = '/moderation/highlights';
export const REPORTS_HREF = '/moderation/reports';

export const toolLinks: ModerationLink[] = [
  {
    icon: faHome,
    href: '/moderation',
    text: 'Home',
    isExternal: false,
    visibleTo: ['screener', 'senior_screener', 'database_manager'],
    exact: true,
  },
  {
    icon: faListCheck,
    href: '/moderation/screen',
    text: 'Screen',
    isExternal: false,
    visibleTo: ['screener', 'senior_screener', 'database_manager'],
  },
  {
    icon: faChartColumn,
    href: '/moderation/activity',
    text: 'Screener activity',
    isExternal: false,
    // Screeners are taken to their own numbers
    visibleTo: ['screener', 'senior_screener', 'database_manager', 'admin'],
  },
  {
    icon: faMedal,
    href: HIGHLIGHTS_HREF,
    text: 'Highlights',
    isExternal: false,
    visibleTo: ['screener', 'admin'],
  },
  {
    icon: faFlag,
    href: REPORTS_HREF,
    text: 'Reports & requests',
    isExternal: false,
    visibleTo: ['admin'],
  },
  {
    icon: faMagnifyingGlass,
    href: '/moderation/user',
    text: 'Find user',
    isExternal: false,
    visibleTo: ['admin'],
  },
  {
    icon: faScroll,
    href: '/moderation/audit',
    text: 'Audit log',
    isExternal: false,
    visibleTo: ['admin'],
  },
];

export const databaseLinks: ModerationLink[] = [
  {
    icon: faBuilding,
    href: '/moderation/database/airlines',
    text: 'Airlines',
    isExternal: false,
    visibleTo: ['database_manager'],
  },
  {
    icon: faCode,
    href: '/moderation/database/developers',
    text: 'Developers',
    isExternal: false,
    visibleTo: ['database_manager'],
  },
  {
    icon: faPuzzlePiece,
    href: '/moderation/database/addons',
    text: 'Addons',
    isExternal: false,
    visibleTo: ['database_manager'],
  },
  {
    icon: faLayerGroup,
    href: '/moderation/database/addon-groups',
    text: 'Addon groups',
    isExternal: false,
    visibleTo: ['database_manager'],
  },
];

export const externalServiceLinks: ModerationLink[] = [
  {
    href: 'https://www.notion.so/cf5aa01ccd91468e85533b37fd46f8a4',
    text: 'Notion',
    icon: faBook,
    isExternal: true,
  },
];
