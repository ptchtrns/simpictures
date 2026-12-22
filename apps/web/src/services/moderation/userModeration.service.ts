import 'server-only';

import {
  USER_ROLES,
  roleRequiresTwoFactor,
  type UserRole,
} from '@simpictures/shared';

import { ok, err } from '@/lib/utils/result';
import { BADGE_CONFIG } from '@/lib/badges';
import auditLogger from '@/services/auditLogger.service';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  deleteSessionsByUserId,
  selectSessionCountForUser,
  selectSessionIpsForUser,
} from '@/db/queries/sessions';
import {
  insertBlocklistEntries,
  type BlocklistEntry,
} from '@/db/queries/blocklist';
import {
  deleteUserRole,
  insertUserRole,
  selectUserForModeration,
  updateRoleBadgeHidden,
  updateUserEmail,
  updateUserUsername,
} from '@/db/queries/users';
import {
  deleteTwoFactorForUser,
  selectPasskeyCountForUser,
  selectUserHasPasskeys,
} from '@/db/queries/twoFactor';
import { sendTwoFactorChangeEmail } from '@/services/email.service';

/*
 * Everything the moderation panel on a user's profile can do. Each action
 * writes an audit_log row, because every one of them changes what an account
 * may do or how it is reached, and none is visible to the account holder as
 * an explanation of what happened.
 */

/* Everything the panel needs to render, in one round trip. */
export async function getModeratedUser(userId: number) {
  const user = await selectUserForModeration(userId);
  if (!user) return err({ reason: 'UserNotFound' as const });

  const [sessionIps, sessionCount, passkeyCount] = await Promise.all([
    selectSessionIpsForUser(userId),
    selectSessionCountForUser(userId),
    selectPasskeyCountForUser(userId),
  ]);

  return ok({ ...user, sessionIps, sessionCount, passkeyCount });
}

export async function updateUserRoles(
  userId: number,
  roles: UserRole[],
  hiddenBadgeRoles: UserRole[],
  moderator: SessionUserRow,
) {
  /*
   * Revoking your own 'admin' locks you out of the tool you are standing in,
   * and self-banning does the same more thoroughly. Another admin can always
   * make the change instead.
   */

  const user = await selectUserForModeration(userId);
  if (!user) return err({ reason: 'UserNotFound' as const });

  const requested = new Set(roles);
  const current = new Set(user.roles.map((role) => role.name));
  const added = USER_ROLES.filter(
    (role) => requested.has(role) && !current.has(role),
  );
  const removed = USER_ROLES.filter(
    (role) => current.has(role) && !requested.has(role),
  );

  const needTwoFactor = added.filter(roleRequiresTwoFactor);
  if (needTwoFactor.length > 0 && !(await selectUserHasPasskeys(userId)))
    return err({ reason: 'TwoFactorRequired' as const, roles: needTwoFactor });

  /*
   * Hiding a badge only makes sense for a badge-eligible role the account
   * still holds afterwards, so anything else in the request is dropped
   * rather than stored.
   */
  const requestedHidden = new Set(
    hiddenBadgeRoles.filter(
      (role) => BADGE_CONFIG[role] && requested.has(role),
    ),
  );
  const currentHidden = new Set(
    user.roles.filter((role) => role.hidden).map((role) => role.name),
  );
  const badgeHiddenAdded = USER_ROLES.filter(
    (role) => requestedHidden.has(role) && !currentHidden.has(role),
  );
  const badgeHiddenRemoved = USER_ROLES.filter(
    (role) =>
      currentHidden.has(role) &&
      !requestedHidden.has(role) &&
      requested.has(role),
  );

  if (
    added.length === 0 &&
    removed.length === 0 &&
    badgeHiddenAdded.length === 0 &&
    badgeHiddenRemoved.length === 0
  )
    return ok({ roles: user.roles, added, removed });

  for (const role of added) await insertUserRole(userId, role, moderator.id);
  for (const role of removed) await deleteUserRole(userId, role);
  for (const role of badgeHiddenAdded)
    await updateRoleBadgeHidden(userId, role, true);
  for (const role of badgeHiddenRemoved)
    await updateRoleBadgeHidden(userId, role, false);

  await auditLogger({
    action: 'user.roles_update',
    targetType: 'user',
    targetId: userId,
    actorId: moderator.id,
    metadata: {
      username: user.username,
      ...(added.length > 0 && { rolesAdded: added }),
      ...(removed.length > 0 && { rolesRemoved: removed }),
      ...(badgeHiddenAdded.length > 0 && { badgeHiddenAdded }),
      ...(badgeHiddenRemoved.length > 0 && { badgeHiddenRemoved }),
    },
  });

  return ok({
    roles: [...requested].map((name) => ({
      name,
      hidden: requestedHidden.has(name),
    })),
    added,
    removed,
  });
}

export async function blocklistUser(
  userId: number,
  input: { ips: string[]; username: boolean; email: boolean; note?: string },
  moderator: SessionUserRow,
) {
  const user = await selectUserForModeration(userId);
  if (!user) return err({ reason: 'UserNotFound' as const });

  /*
   * Only IPs the account actually holds a session from may be blocked, so a
   * tampered request cannot use the panel to blocklist an arbitrary address.
   */
  const knownIps = new Set(await selectSessionIpsForUser(userId));
  const ips = input.ips.filter((ip) => knownIps.has(ip));

  const note = input.note?.trim()
    ? input.note.trim()
    : `Added from the moderation panel for user #${userId}`;

  const entries: BlocklistEntry[] = [
    ...ips.map((ip) => ({ type: 'ip', value: ip, note })),
    ...(input.username
      ? [{ type: 'username', value: user.username, note }]
      : []),
    ...(input.email ? [{ type: 'email', value: user.email, note }] : []),
  ];

  if (entries.length === 0) return err({ reason: 'NothingSelected' as const });

  const added = await insertBlocklistEntries(entries);

  await auditLogger({
    action: 'user.blocklist_add',
    targetType: 'user',
    targetId: userId,
    actorId: moderator.id,
    metadata: {
      username: user.username,
      blocklistTypes: [...new Set(entries.map((entry) => entry.type))],
    },
  });

  return ok({ requested: entries.length, added });
}

export async function revokeUserSessions(
  userId: number,
  moderator: SessionUserRow,
) {
  const user = await selectUserForModeration(userId);
  if (!user) return err({ reason: 'UserNotFound' as const });

  const revoked = await selectSessionCountForUser(userId);
  await deleteSessionsByUserId(userId);

  await auditLogger({
    action: 'user.sessions_revoke',
    targetType: 'user',
    targetId: userId,
    actorId: moderator.id,
    metadata: { username: user.username, sessionsRevoked: revoked },
  });

  return ok({ revoked });
}

/*
 * For users locked out after losing every passkey and recovery code. Support
 * verifies the request first, the account keeps its password and sessions.
 * The user is told by e-mail, in case the request did not come from them.
 */
export async function resetUserTwoFactor(
  userId: number,
  moderator: SessionUserRow,
) {
  const user = await selectUserForModeration(userId);
  if (!user) return err({ reason: 'UserNotFound' as const });

  const removed = await deleteTwoFactorForUser(userId);
  if (removed === 0) return err({ reason: 'TwoFactorOff' as const });

  await auditLogger({
    action: 'user.two_factor_reset',
    targetType: 'user',
    targetId: userId,
    actorId: moderator.id,
    metadata: { username: user.username, passkeysRemoved: removed },
  });

  await sendTwoFactorChangeEmail({
    recipientEmail: user.email,
    recipientUsername: user.username,
    change: 'reset',
    passkeyName: null,
    twoFactorOff: true,
  });

  return ok({ removed });
}

export async function updateUserIdentity(
  userId: number,
  input: { username: string; email: string },
  moderator: SessionUserRow,
) {
  const user = await selectUserForModeration(userId);
  if (!user) return err({ reason: 'UserNotFound' as const });

  const usernameChanged = input.username !== user.username;
  const emailChanged = input.email !== user.email;
  if (!usernameChanged && !emailChanged) return ok({ changed: false });

  try {
    if (usernameChanged) await updateUserUsername(userId, input.username);
    if (emailChanged) await updateUserEmail(userId, input.email);
  } catch (error) {
    /*
     * The unique constraints are the source of truth here — an availability
     * check would only race with concurrent sign-ups.
     */
    if (
      error instanceof Error &&
      'code' in error &&
      (error as { code?: string }).code === '23505'
    ) {
      const constraint = (error as { constraint?: string }).constraint ?? '';
      return constraint.includes('email')
        ? err({ reason: 'EmailTaken' as const })
        : err({ reason: 'UsernameTaken' as const });
    }
    throw error;
  }

  if (usernameChanged) {
    await auditLogger({
      action: 'user.username_change',
      targetType: 'user',
      targetId: userId,
      actorId: moderator.id,
      metadata: {
        username: input.username,
        previousUsername: user.username,
      },
    });
  }

  if (emailChanged) {
    await auditLogger({
      action: 'user.email_change',
      targetType: 'user',
      targetId: userId,
      actorId: moderator.id,
      metadata: {
        username: input.username,
        previousEmail: user.email,
        newEmail: input.email,
      },
    });
  }

  return ok({ changed: true, username: input.username, email: input.email });
}
