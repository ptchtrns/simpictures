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

/* Screens the regular submission queue and votes on highlights. */
export function sessionUserIsScreener(
  user: SessionUserRow | null | undefined,
): user is SessionUserRow {
  return can(user, USER_ROLE.SCREENER);
}

/* Screens escalated submissions. */
export function sessionUserIsSeniorScreener(
  user: SessionUserRow | null | undefined,
): user is SessionUserRow {
  return can(user, USER_ROLE.SENIOR_SCREENER);
}

/*
 * Adds airlines, developers, addons and aircraft to the catalog, and screens
 * submissions with uploader-typed values that need resolving into it.
 */
export function sessionUserIsDatabaseManager(
  user: SessionUserRow | null | undefined,
): user is SessionUserRow {
  return can(user, USER_ROLE.DATABASE_MANAGER);
}

/* Handles users, highlight decisions, the audit log and GDPR exports. */
export function sessionUserIsAdmin(
  user: SessionUserRow | null | undefined,
): user is SessionUserRow {
  return can(user, USER_ROLE.ADMIN);
}

/*
 * Works at least one screening queue. Which queue a submission is in decides
 * the role needed to act on it, see screeningAccess.
 */
export function sessionUserCanScreen(
  user: SessionUserRow | null | undefined,
): user is SessionUserRow {
  return (
    sessionUserIsScreener(user) ||
    sessionUserIsSeniorScreener(user) ||
    sessionUserIsDatabaseManager(user)
  );
}

/* Votes on highlights and sees moderation details on pictures. */
export function sessionUserIsStaff(
  user: SessionUserRow | null | undefined,
): user is SessionUserRow {
  return sessionUserIsScreener(user) || sessionUserIsAdmin(user);
}

/* May open the moderation area at all. */
export function sessionUserCanOpenModeration(
  user: SessionUserRow | null | undefined,
): user is SessionUserRow {
  return sessionUserIsStaff(user) || sessionUserCanScreen(user);
}

/*
 * Sees every screener's activity statistics. Not a type guard, as screeners
 * failing it are still sent to their own numbers.
 */
export function sessionUserCanReviewScreeners(
  user: SessionUserRow | null | undefined,
): boolean {
  return sessionUserIsAdmin(user) || sessionUserIsSeniorScreener(user);
}

/* Anyone who screens sees their own activity statistics. */
export function sessionUserCanViewScreenerActivity(
  user: SessionUserRow | null | undefined,
  screenerId: number,
): boolean {
  return (
    sessionUserCanReviewScreeners(user) ||
    (sessionUserCanScreen(user) && user.id === screenerId)
  );
}
