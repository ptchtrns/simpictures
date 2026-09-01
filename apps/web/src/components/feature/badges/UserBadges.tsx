import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  USER_ROLE,
  PATREON_TIER_ROLES,
  type UserRole,
} from '@simpictures/shared';
import { BADGE_CONFIG } from '@/lib/badges';
import Tooltip from '@/components/common/Tooltip';
import { cn } from '@/lib/utils/cn';
import clsx from 'clsx';

/*
 * The 3 Patreon tier roles collapse to a single crown badge — a member only
 * ever holds one, but this picks the highest if that ever isn't true.
 */
function badgeRolesOf(roles: UserRole[]): UserRole[] {
  const patreonTier = [...PATREON_TIER_ROLES]
    .reverse()
    .find((role) => roles.includes(role));

  return [
    USER_ROLE.GOOD_UPLOADER,
    ...(patreonTier ? [patreonTier] : []),
    USER_ROLE.SCREENER,
    USER_ROLE.ADMIN,
  ].filter((role) => roles.includes(role));
}

const UserBadges = ({
  roles,
  hiddenRoles,
  className,
}: {
  roles: UserRole[];
  hiddenRoles: UserRole[];
  className?: string;
}) => {
  const badgeRoles = badgeRolesOf(roles).filter(
    (role) => !hiddenRoles.includes(role),
  );
  if (badgeRoles.length === 0) return null;

  return (
    <div className={cn('inline-flex items-center gap-1', className)}>
      {badgeRoles.map((role) => {
        const badge = BADGE_CONFIG[role];
        if (!badge) return null;
        return (
          <Tooltip key={role} content={badge.description} position="bottom">
            <FontAwesomeIcon
              aria-label={badge.description}
              icon={badge.icon}
              className={clsx('text-xs', badge.style)}
            />
          </Tooltip>
        );
      })}
    </div>
  );
};

export default UserBadges;
