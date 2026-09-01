import BlockElement from '@/components/common/BlockElement';
import { displayDate } from '@/lib/utils/displayDate';
import { generatePfpWithPreview } from '@/lib/utils/generatePfpWithPreview';
import { faAngleRight } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Image from 'next/image';
import Link from 'next/link';
import type { UserRole } from '@simpictures/shared';
import UserBadges from '@/components/feature/badges/UserBadges';

export const UserCard = ({
  username,
  pfp,
  previewHash,
  storageVersion,
  shortBio,
  joined,
  roles,
  hiddenBadgeRoles,
  className,
}: {
  username: string;
  pfp: string;
  previewHash: string;
  storageVersion: 1 | 2;
  shortBio: string;
  joined: Date;
  roles: UserRole[];
  hiddenBadgeRoles: UserRole[];
  className?: string;
}) => {
  return (
    <Link href={`/member/${username}`} className={`${className}`}>
      <BlockElement className="p-6 flex xl:flex-col flex-row gap-4 md:gap-6 items-center xl:items-baseline h-[160px] xl:h-full">
        <div className="w-[110px] h-[110px] xl:w-[140px] xl:h-[140px] relative inline-block align-top shrink-0">
          <Image
            {...generatePfpWithPreview(
              pfp,
              previewHash,
              storageVersion,
              'small',
            )}
            fill
            alt={`${username}'s profile picture`}
            quality={100}
            className="border-4 border-white dark:border-sp-gray-700 rounded-full whitespace-nowrap"
          />
        </div>
        <div className="grow"></div>
        <div className="flex items-end w-full">
          <div className="grow">
            <span className="flex items-center gap-2 text-xl font-bold">
              {username}
              <UserBadges roles={roles} hiddenRoles={hiddenBadgeRoles} />
            </span>
            <span className="block text-sp-gray-500 dark:text-sp-gray-400 text-sm">
              Joined {displayDate(new Date(joined))}
            </span>
            {shortBio && (
              <span className="text-sp-gray-500 dark:text-sp-gray-400 mt-2 line-clamp-2 text-sm">
                {shortBio}
              </span>
            )}
          </div>
          <FontAwesomeIcon
            aria-hidden="true"
            icon={faAngleRight}
            className="text-xl text-sp-gray-500 dark:text-sp-gray-400 mb-2"
          />
        </div>
      </BlockElement>
    </Link>
  );
};

export const VerticalUserCard = ({
  username,
  pfp,
  previewHash,
  storageVersion,
  shortBio,
  joined,
  className, // eslint-disable-line @typescript-eslint/no-unused-vars
}: {
  username: string;
  pfp: string;
  previewHash: string;
  storageVersion: 1 | 2;
  shortBio: string;
  joined: Date;
  className?: string;
}) => {
  return (
    <Link href={`/member/${username}`}>
      <div className="shrink-0 grow">
        <div className="w-[140px] h-[140px] relative inline-block">
          <Image
            {...generatePfpWithPreview(
              pfp,
              previewHash,
              storageVersion,
              'small',
            )}
            fill
            alt={`${username}'s profile picture`}
            quality={100}
            className="border-4 border-white dark:border-sp-gray-700 rounded-full whitespace-nowrap"
          />
        </div>
      </div>
      <div>
        <span className="block text-xl font-bold">{username}</span>
        <span className="block text-sp-gray-500 dark:text-sp-gray-400 text-sm">
          Joined {displayDate(new Date(joined))}
        </span>
        <span className="text-sp-gray-500 dark:text-sp-gray-400 mt-2 line-clamp-2">
          {shortBio}
        </span>
      </div>
    </Link>
  );
};
