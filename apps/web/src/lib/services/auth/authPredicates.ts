import SessionUser, { USER_STATUS } from '@/types/SessionUser';

export function sessionUserIsActive(
  user: SessionUser | null,
): user is SessionUser {
  return (
    !!user &&
    user.status !== USER_STATUS.UNVERIFIED &&
    user.status !== USER_STATUS.BANNED
  );
}

export function sessionUserIsModerator(
  user: SessionUser | null,
): user is SessionUser {
  return !!user && user.status === USER_STATUS.MODERATOR;
}
