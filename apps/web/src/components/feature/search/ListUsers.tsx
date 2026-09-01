'use client';

import { Fragment, useEffect, useState } from 'react';
import { UserCard } from './UserCard';
import SkeletonElement from '@/components/common/SkeletonElement';
import type { UserRole } from '@simpictures/shared';

const ListUsers = ({ q, limit }: { q: string; limit?: number }) => {
  const [userResult, setUserResult] = useState<
    | {
        username: string;
        pfp: string;
        pfpPreviewHash: string;
        pfpStorageVersion: 1 | 2;
        quickBio: string;
        createdAt: Date;
        roles: UserRole[];
        hiddenBadgeRoles: UserRole[];
      }[]
    | null
  >(null);

  useEffect(() => {
    const loadUsers = async () => {
      const members = await fetch(
        `/api/v1/members?${new URLSearchParams({ q, limit: String(limit || 100) })}`,
      ).then((r) => r.json());
      setUserResult(members.data);
    };
    loadUsers();
  }, [q, limit]);

  return (
    <div className="flex flex-col xl:grid xl:grid-cols-4 gap-4">
      {userResult &&
        userResult.map((user) => (
          <Fragment key={user.username}>
            <UserCard
              username={user.username}
              pfp={user.pfp}
              previewHash={user.pfpPreviewHash}
              storageVersion={user.pfpStorageVersion}
              shortBio={user.quickBio}
              joined={user.createdAt}
              roles={user.roles}
              hiddenBadgeRoles={user.hiddenBadgeRoles}
            />
          </Fragment>
        ))}
      {q &&
        !userResult &&
        Array.from({ length: limit || 20 }).map((_, index) => (
          <SkeletonElement
            key={`user-skelethon-${index}`}
            className="h-40 xl:h-[320px]"
          />
        ))}
    </div>
  );
};

export default ListUsers;
