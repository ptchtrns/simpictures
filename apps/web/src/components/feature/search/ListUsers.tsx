'use client';

import axios from 'axios';
import { Fragment, useEffect, useState } from 'react';
import { UserCard } from './UserCard';
import SkeletonElement from '@/components/common/SkeletonElement';

const ListUsers = ({ q, limit }: { q: string; limit?: number }) => {
  const [userResult, setUserResult] = useState<
    | {
        username: string;
        pfp: string;
        pfp_preview_hash: string;
        pfp_storage_version: 1 | 2;
        quick_bio: string;
        created_at: Date;
      }[]
    | null
  >(null);

  useEffect(() => {
    const fetch = async () => {
      const members = (
        await axios.get(`/api/v1/members`, {
          params: {
            q: q,
            limit: limit || 100,
          },
        })
      ).data;
      setUserResult(members);
    };
    fetch();
  }, [q, limit]);

  return (
    <div className="flex flex-col xl:grid xl:grid-cols-4 gap-4">
      {userResult &&
        userResult.map((user) => (
          <Fragment key={user.username}>
            <UserCard
              username={user.username}
              pfp={user.pfp}
              previewHash={user.pfp_preview_hash}
              storageVersion={user.pfp_storage_version}
              shortBio={user.quick_bio}
              joined={user.created_at}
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
