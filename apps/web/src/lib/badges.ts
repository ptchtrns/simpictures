import {
  faStar,
  faCrown,
  faShieldHalved,
  faEye,
} from '@fortawesome/free-solid-svg-icons';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
  USER_ROLE,
  type UserRole,
  type UserRoleObject,
} from '@simpictures/shared';

/*
 * Not every role is a badge — 'email_verified' and 'banned' are permissions,
 * not achievements, so they carry no icon here. The 3 Patreon tiers share one
 * icon (a crown) but keep their own label/description for the tooltip.
 */
export const BADGE_CONFIG: Partial<
  Record<UserRole, { icon: IconDefinition; description: string; style: string }>
> = {
  [USER_ROLE.GOOD_UPLOADER]: {
    icon: faStar,
    description: 'Good Uploader — 30+ accepted submissions, 80%+ accept rate',
    style: 'text-sp-gray-400',
  },
  [USER_ROLE.PATREON_SUPPORTER]: {
    icon: faCrown,
    description: 'Patreon Supporter',
    style: 'text-sp-gold-400',
  },
  [USER_ROLE.PATREON_SUPER_SUPPORTER]: {
    icon: faCrown,
    description: 'Patreon Super Supporter',
    style: 'text-sp-gold-400',
  },
  [USER_ROLE.PATREON_SPONSOR]: {
    icon: faCrown,
    description: 'Patreon Sponsor',
    style: 'text-sp-gold-400',
  },
  [USER_ROLE.SCREENER]: {
    icon: faEye,
    description: 'Screener',
    style: 'text-sp-blue-400',
  },
  [USER_ROLE.ADMIN]: {
    icon: faShieldHalved,
    description: 'Site administrator',
    style: 'text-sp-blue-400',
  },
};

// A role only counts as a badge if it's visible and mapped in BADGE_CONFIG.
export const hasVisibleBadge = (roles: UserRoleObject[]) =>
  roles.some((role) => !role.hidden && BADGE_CONFIG[role.name]);
