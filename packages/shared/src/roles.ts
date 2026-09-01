/*
 * Roles are additive and independent: a user holds any combination of them,
 * and holding one never implies another. There is no hierarchy — an admin who
 * also screens submissions holds both 'admin' and 'screener'.
 *
 * 'banned' is a role like the others, but it is a denial: every permission
 * helper refuses a banned user before looking at anything else.
 *
 * These values mirror the `user_role` enum in the database.
 */
export const USER_ROLES = [
  'email_verified',
  'screener',
  'admin',
  'banned',
  'good_uploader',
  'patreon_supporter',
  'patreon_super_supporter',
  'patreon_sponsor',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export type UserRoleObject = {
  name: UserRole;
  hidden: boolean;
};

export const USER_ROLE = {
  EMAIL_VERIFIED: 'email_verified',
  SCREENER: 'screener',
  ADMIN: 'admin',
  BANNED: 'banned',
  GOOD_UPLOADER: 'good_uploader',
  PATREON_SUPPORTER: 'patreon_supporter',
  PATREON_SUPER_SUPPORTER: 'patreon_super_supporter',
  PATREON_SPONSOR: 'patreon_sponsor',
} as const satisfies Record<string, UserRole>;

export function isUserRole(value: string): value is UserRole {
  return (USER_ROLES as readonly string[]).includes(value);
}

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  email_verified: 'E-mail verified',
  screener: 'Screener',
  admin: 'Admin',
  banned: 'Banned',
  good_uploader: 'Good Uploader',
  patreon_supporter: 'Supporter',
  patreon_super_supporter: 'Super Supporter',
  patreon_sponsor: 'Sponsor',
};

/*
 * All 3 Patreon tiers in ascending order — used to pick "the highest tier"
 * when more than one is entitled, and to derive upload-limit boosts.
 */
export const PATREON_TIER_ROLES = [
  USER_ROLE.PATREON_SUPPORTER,
  USER_ROLE.PATREON_SUPER_SUPPORTER,
  USER_ROLE.PATREON_SPONSOR,
] as const satisfies readonly UserRole[];
