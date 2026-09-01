import {
  faStar,
  faCrown,
  faCameraRetro,
  faShieldHalved,
} from '@fortawesome/free-solid-svg-icons';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { USER_ROLE, type UserRole } from '@simpictures/shared';

/*
 * Not every role is a badge — 'email_verified' and 'banned' are permissions,
 * not achievements, so they carry no icon here. The 3 Patreon tiers share one
 * icon (a crown) but keep their own label/description for the tooltip.
 */
export const BADGE_CONFIG: Partial<
  Record<UserRole, { icon: IconDefinition; description: string }>
> = {
  [USER_ROLE.GOOD_UPLOADER]: {
    icon: faStar,
    description: 'Good Uploader — 30+ accepted submissions, 80%+ accept rate',
  },
  [USER_ROLE.PATREON_SUPPORTER]: {
    icon: faCrown,
    description: 'Patreon Supporter',
  },
  [USER_ROLE.PATREON_SUPER_SUPPORTER]: {
    icon: faCrown,
    description: 'Patreon Super Supporter',
  },
  [USER_ROLE.PATREON_SPONSOR]: {
    icon: faCrown,
    description: 'Patreon Sponsor',
  },
  [USER_ROLE.SCREENER]: {
    icon: faCameraRetro,
    description: 'Screener',
  },
  [USER_ROLE.ADMIN]: {
    icon: faShieldHalved,
    description: 'Site administrator',
  },
};
