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
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const USER_ROLE = {
  EMAIL_VERIFIED: 'email_verified',
  SCREENER: 'screener',
  ADMIN: 'admin',
  BANNED: 'banned',
} as const satisfies Record<string, UserRole>;

export function isUserRole(value: string): value is UserRole {
  return (USER_ROLES as readonly string[]).includes(value);
}

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  email_verified: 'E-mail verified',
  screener: 'Screener',
  admin: 'Admin',
  banned: 'Banned',
};
