import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { type UserRoleObject } from '@simpictures/shared';
import { BADGE_CONFIG } from '@/lib/badges';
import Tooltip from '@/components/common/Tooltip';
import { cn } from '@/lib/utils/cn';
import clsx from 'clsx';

const UserBadges = ({
  roles,
  className,
}: {
  roles: UserRoleObject[];
  className?: string;
}) => {
  if (roles.length === 0) return null;

  return (
    <div className={cn('inline-flex items-center gap-1', className)}>
      {roles.map((role) => {
        if (role.hidden) return null;
        const badge = BADGE_CONFIG[role.name];
        if (!badge) return null;
        return (
          <Tooltip
            key={role.name}
            content={badge.description}
            position="bottom"
          >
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
