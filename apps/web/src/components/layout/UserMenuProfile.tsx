'use client';

import Link from 'next/link';
import Image from 'next/image';
import {
  DropdownMenuLinkItem,
  DropdownMenuSeparator,
} from '@/components/common/Dropdown';
import type { SessionUserRow } from '@/db/queries/sessions';
import { generatePfpWithPreview } from '@/lib/utils/generatePfpWithPreview';

// Top of the user menu in the header and mobile navigation
const UserMenuProfile = ({ user }: { user: SessionUserRow }) => {
  return (
    <>
      <DropdownMenuLinkItem
        render={<Link href={'/member/' + user.username} />}
        className="flex gap-3 items-center w-auto -mx-1.5 -mt-1.5 px-4.5 py-3 rounded-none text-inherit dark:text-inherit"
      >
        <div className="size-10 relative rounded-full shrink-0">
          <Image
            {...generatePfpWithPreview(
              user.pfp,
              user.pfpPreviewHash,
              user.pfpStorageVersion,
              'small',
            )}
            fill
            alt={`${user.username}'s profile picture`}
            className="rounded-full"
          />
        </div>
        <div className="flex-1 min-w-0">
          <span className="block font-bold">{user.username}</span>
          <span className="block text-sp-gray-500 dark:text-sp-gray-400 text-sm truncate">
            {user.quickBio}
          </span>
        </div>
      </DropdownMenuLinkItem>
      {/* Curves down at the ends, like the top of the mobile navigation */}
      <DropdownMenuSeparator className="-mx-1.5 mt-0 -mb-0.5 h-2 rounded-t-xl" />
    </>
  );
};

export default UserMenuProfile;
