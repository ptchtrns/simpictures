"use client";

import axios from "axios";
import { Fragment, useEffect, useState } from "react";
import { HorizontalUserCard, VerticalUserCard } from "./UserCard";
import {
  HorizontalUserCardSkelethon,
  VerticalUserCardSkelethon,
} from "./UserSkelethon";

const ListUsers = ({ q, limit }: { q: string; limit?: number }) => {
  const [userResult, setUserResult] = useState<
    | {
        username: string;
        pfp: string;
        pfp_preview_hash: string;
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
            <VerticalUserCard
              username={user.username}
              pfp={user.pfp}
              previewHash={user.pfp_preview_hash}
              shortBio={user.quick_bio}
              joined={user.created_at}
              className="hidden xl:flex"
            />
            <HorizontalUserCard
              username={user.username}
              pfp={user.pfp}
              previewHash={user.pfp_preview_hash}
              shortBio={user.quick_bio}
              joined={user.created_at}
              className="block xl:hidden"
            />
          </Fragment>
        ))}
      {q &&
        !userResult &&
        Array.from({ length: limit || 20 }).map((_, index) => (
          <Fragment key={`user-skelethon-${index}`}>
            <VerticalUserCardSkelethon className="hidden xl:flex" />
            <HorizontalUserCardSkelethon className="block xl:hidden" />
          </Fragment>
        ))}
    </div>
  );
};

export default ListUsers;
