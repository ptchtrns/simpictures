import { USER_ROLE, type UserRole } from '@simpictures/shared';
import type { SessionUserRow } from '@/db/queries/sessions';

/*
 * Every permission question about a signed-in user goes through here.
 *
 * Roles are independent — 'admin' does not imply 'screener', so an admin who
 * also screens submissions holds both. 'banned' overrides everything: a banned
 * user holds no permission regardless of the other roles on the account.
 */

export function hasRole(
  user: Pick<SessionUserRow, 'roles'> | null | undefined,
  role: UserRole,
): boolean {
  return !!user && user.roles.includes(role);
}

export function sessionUserIsBanned(
  user: Pick<SessionUserRow, 'roles'> | null | undefined,
): boolean {
  return hasRole(user, USER_ROLE.BANNED);
}

/*
 * Holds the role and is not banned. Everything that grants an ability goes
 * through this rather than through hasRole directly.
 */
function can(
  user: SessionUserRow | null | undefined,
  role: UserRole,
): user is SessionUserRow {
  return !!user && !sessionUserIsBanned(user) && user.roles.includes(role);
}

/* Verified email and not banned — the bar for taking part at all. */
export function sessionUserIsActive(
  user: SessionUserRow | null | undefined,
): user is SessionUserRow {
  return can(user, USER_ROLE.EMAIL_VERIFIED);
}

/* Screens the submission queue and votes on highlights. */
export function sessionUserIsScreener(
  user: SessionUserRow | null | undefined,
): user is SessionUserRow {
  return can(user, USER_ROLE.SCREENER);
}

/* Handles escalations, highlight decisions, the audit log and GDPR exports. */
export function sessionUserIsAdmin(
  user: SessionUserRow | null | undefined,
): user is SessionUserRow {
  return can(user, USER_ROLE.ADMIN);
}

/* May open the moderation area at all — the union of the staff roles. */
export function sessionUserIsStaff(
  user: SessionUserRow | null | undefined,
): user is SessionUserRow {
  return sessionUserIsScreener(user) || sessionUserIsAdmin(user);
}
