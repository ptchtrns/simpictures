import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { faMagnifyingGlass, faPlus } from '@fortawesome/free-solid-svg-icons';

export type MobileTabId = 'home' | 'find' | 'upload';

type MobileTab = {
  id: MobileTabId;
  href: string;
  /** The logo is shown without an icon. */
  icon?: IconDefinition;
  text: string;
  isActive: (pathname: string) => boolean;
};

// Tabs of the mobile navigation and its skeleton, Menu is added separately
export const mobileTabs: MobileTab[] = [
  {
    id: 'home',
    href: '/',
    text: 'Home',
    isActive: (pathname) => pathname === '/' || pathname === '',
  },
  {
    id: 'find',
    href: '/find/members',
    icon: faMagnifyingGlass,
    text: 'Find',
    isActive: (pathname) => pathname.startsWith('/find'),
  },
  {
    id: 'upload',
    href: '/upload/',
    icon: faPlus,
    text: 'Upload',
    isActive: (pathname) => pathname.startsWith('/upload'),
  },
];
