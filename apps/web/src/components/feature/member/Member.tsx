'use client';

import { displayDate } from '@/lib/utils/displayDate';
import ReadMore from '@/components/common/ReadMore';
import SanitizeContent from '@/components/common/SanitizeContent';
import Image from 'next/image';
import { blurHashToDataURL } from '@/lib/utils/pixelsToBase64';
import {
  faCopy,
  faEllipsis,
  faFlag,
  faPen,
  faShare,
  faUserShield,
} from '@fortawesome/free-solid-svg-icons';
import {
  RoundedButton,
  RoundedButtonDiv,
} from '@/components/common/RoundedButton';
import { faCheck } from '@fortawesome/free-solid-svg-icons';
import { Button } from '@/components/common/Button';
import Modal from '@/components/common/Modal';
import { useContext, useState } from 'react';
import type { MemberRow } from '@/db/queries/users';
import ShareLinkComponent from '@/components/common/ShareLinkComponent';
import Link from 'next/link';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuButtonOption,
  DropdownMenuLinkOption,
  DropdownMenuContent,
} from '@/components/common/Dropdown';
import BlockElement from '@/components/common/BlockElement';
import { isHexColor } from '@/lib/utils/isHexColor';
import { generateBannerUrl } from '@simpictures/shared';
import { generatePfpWithPreview } from '@/lib/utils/generatePfpWithPreview';
import { AuthContext } from '@/components/layout/AuthWrapper';
import {
  sessionUserIsActive,
  sessionUserIsAdmin,
} from '@/lib/utils/authPredicates';
import ReportModal from '@/components/feature/report/ReportModal';
import UserModerationModal from '@/components/feature/moderation/UserModerationModal';
import UserBadges from '@/components/feature/badges/UserBadges';
import { hasVisibleBadge } from '@/lib/badges';

const Member = ({
  userObject,
  sameUserMode,
}: {
  userObject: MemberRow;
  sameUserMode: boolean;
}) => {
  const [shareModal, setShareModal] = useState(false);
  const [moderationModal, setModerationModal] = useState(false);
  const [reportModal, setReportModal] = useState(false);
  const { user } = useContext(AuthContext);
  const isAdmin = sessionUserIsAdmin(user);
  const canReport = sessionUserIsActive(user) && user.id !== userObject.id;

  return (
    <>
      <Modal
        isOpen={shareModal}
        onClose={() => setShareModal(false)}
        label="Share profile"
      >
        <h2>Share</h2>
        <div className="my-4">
          <ShareLinkComponent
            id={`member`}
            url={`https://simpictures.com/member/${userObject.username}`}
            shareText={`Check out ${userObject.username} on SimPictures!`}
          />
        </div>
        <Button
          text="Ok"
          icon={faCheck}
          onClick={() => setShareModal(false)}
          variant="blue"
          className="mt-4"
        />
      </Modal>
      {canReport && (
        <ReportModal
          isOpen={reportModal}
          onClose={() => setReportModal(false)}
          mode="report"
          targetType="user"
          targetId={userObject.id}
        />
      )}
      {isAdmin && (
        <UserModerationModal
          isOpen={moderationModal}
          onClose={() => setModerationModal(false)}
          userId={userObject.id}
        />
      )}
      <h1 className="sr-only">{userObject.username}</h1>
      <BlockElement className="mb-2">
        <div className="relative z-0">
          <div className="relative">
            <div
              className={`w-full aspect-2.5/1 bg-cover bg-center relative rounded-[11px] overflow-hidden`}
              style={
                isHexColor(userObject.banner)
                  ? { backgroundColor: userObject.banner }
                  : undefined
              }
            >
              <div
                className={`absolute inset-0 bg-linear-to-t z-2 ${isHexColor(userObject.banner) ? 'from-black/20' : 'from-black/30'} via-transparent`}
              ></div>
              {!isHexColor(userObject.banner) && (
                <Image
                  fill
                  unoptimized
                  src={generateBannerUrl(
                    userObject.banner,
                    userObject.bannerStorageVersion,
                    'full',
                  )}
                  alt="User's banner"
                  {...(userObject.bannerPreviewHash && {
                    placeholder: 'blur',
                    blurDataURL: blurHashToDataURL(
                      userObject.bannerPreviewHash,
                    ),
                  })}
                />
              )}
            </div>
            <div className="absolute -bottom-12.5 flex items-center text-white w-full px-8 z-5">
              <div className="w-31.25 h-31.25 lg:w-50 lg:h-50 relative inline-block align-top mx-auto lg:ml-0 lg:mr-6">
                <Image
                  {...generatePfpWithPreview(
                    userObject.pfp,
                    userObject.pfpPreviewHash,
                    userObject.pfpStorageVersion,
                    'full',
                  )}
                  fill
                  alt={`${userObject.username}'s profile picture`}
                  quality={100}
                  className="border-8 border-white dark:border-sp-gray-700 rounded-full"
                />
              </div>
              <div className="lg:flex hidden flex-col gap-1">
                <div aria-hidden className="text-3xl font-bold">
                  {userObject.username}
                </div>
                <span className="block">{userObject.quickBio}</span>
              </div>
            </div>
          </div>
          <div className="flex z-5 gap-4 px-3 sm:px-6 my-4 relative justify-end">
            {sameUserMode && (
              <Link
                href="/settings"
                className="hidden lg:flex items-center cursor-pointer group gap-1"
              >
                <RoundedButtonDiv icon={faPen} />
                <span className="block leading-10 text-sp-gray-500 dark:text-sp-gray-400 select-none px-1 text-sm">
                  Edit
                </span>
              </Link>
            )}
            <div
              className="hidden lg:flex items-center cursor-pointer group gap-1"
              onClick={() => {
                navigator.clipboard.writeText(userObject.id.toString());
              }}
            >
              <RoundedButton icon={faCopy} aria-label="Copy user ID" />
              <span className="block leading-10 text-sp-gray-500 dark:text-sp-gray-400 select-none px-1 text-sm">
                Copy ID
              </span>
            </div>
            {isAdmin && (
              <div
                className="hidden lg:flex items-center cursor-pointer group gap-1"
                onClick={() => {
                  setModerationModal(true);
                }}
              >
                <RoundedButton
                  icon={faUserShield}
                  aria-label="Open the moderation panel"
                />
                <span className="block leading-10 text-sp-gray-500 dark:text-sp-gray-400 select-none px-1 text-sm">
                  Moderate
                </span>
              </div>
            )}
            <div
              className="hidden lg:flex items-center cursor-pointer group gap-1"
              onClick={() => {
                setShareModal(true);
              }}
            >
              <RoundedButton icon={faShare} aria-label="Share profile" />
              <span className="block leading-10 text-sp-gray-500 dark:text-sp-gray-400 select-none px-1 text-sm">
                Share
              </span>
            </div>
            {canReport && (
              <div
                className="hidden lg:flex items-center cursor-pointer group gap-1"
                onClick={() => {
                  setReportModal(true);
                }}
              >
                <RoundedButton icon={faFlag} aria-label="Report profile" />
                <span className="block leading-10 text-sp-gray-500 dark:text-sp-gray-400 select-none px-1 text-sm">
                  Report
                </span>
              </div>
            )}
            <div className="block lg:hidden">
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label="More options"
                  className="flex items-center cursor-pointer group gap-1"
                >
                  <RoundedButtonDiv icon={faEllipsis} />
                  <span className="block leading-10 text-sp-gray-500 dark:text-sp-gray-400 select-none px-1 text-sm">
                    More
                  </span>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  {sameUserMode && (
                    <DropdownMenuLinkOption
                      href="/settings"
                      icon={faPen}
                      text="Edit"
                    />
                  )}
                  <DropdownMenuButtonOption
                    icon={faCopy}
                    text="Copy user ID"
                    onClick={() => {
                      navigator.clipboard.writeText(userObject.id.toString());
                    }}
                  />
                  <DropdownMenuButtonOption
                    icon={faShare}
                    text="Share"
                    onClick={() => {
                      setShareModal(true);
                    }}
                  />
                  {isAdmin && (
                    <DropdownMenuButtonOption
                      icon={faUserShield}
                      text="Moderation panel"
                      onClick={() => {
                        setModerationModal(true);
                      }}
                    />
                  )}
                  {canReport && (
                    <DropdownMenuButtonOption
                      icon={faFlag}
                      text="Report"
                      onClick={() => {
                        setReportModal(true);
                      }}
                    />
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
          <div className="px-6 sm:px-12 pb-4 xl:pr-[15%]">
            <div className="inline-block align-top w-full">
              {/* Mobile version divs */}
              <div className="flex flex-col items-center lg:hidden pb-3">
                <div aria-hidden className="text-3xl font-bold mb-1">
                  {userObject.username}
                </div>
                <span className="block">{userObject.quickBio}</span>
              </div>
              {/* Mobile version divs END */}
              {userObject.bio && (
                <div className="pb-4">
                  <span className="text-sp-gray-500 dark:text-sp-gray-400 text-sm">
                    Bio
                  </span>
                  <div style={{ whiteSpace: 'pre-wrap' }} className="mt-1">
                    <ReadMore maxLines={4}>
                      <SanitizeContent
                        data={userObject.bio as string}
                        className="text-md"
                      />
                    </ReadMore>
                  </div>
                </div>
              )}
              <div className="pb-2 pr-6 inline-block">
                <span className="text-sp-gray-500 dark:text-sp-gray-400 text-sm">
                  Pictures
                </span>
                <span className="block">{userObject.acceptedPhotosCount}</span>
              </div>
              <div className="pb-2 pr-6 inline-block">
                <span className="text-sp-gray-500 dark:text-sp-gray-400 text-sm">
                  Accept ratio
                </span>
                <span className="block">
                  {userObject.acceptedPhotosCount +
                    userObject.rejectedPhotosCount ===
                  0
                    ? 0
                    : Math.round(
                        (userObject.acceptedPhotosCount /
                          (userObject.acceptedPhotosCount +
                            userObject.rejectedPhotosCount)) *
                          100,
                      )}
                  %
                </span>
              </div>
              {userObject.homeAirportIcao && (
                <div className="pb-2 pr-6 inline-block">
                  <span className="text-sp-gray-500 dark:text-sp-gray-400 text-sm">
                    Based in
                  </span>
                  <span className="block">{userObject.homeAirportIcao}</span>
                </div>
              )}
              {hasVisibleBadge(userObject.roles) && (
                <div className="pb-2 pr-6 inline-block">
                  <span className="text-sp-gray-500 dark:text-sp-gray-400 text-sm">
                    Roles
                  </span>
                  <UserBadges roles={userObject.roles} className="block" />
                </div>
              )}
              <div className="pb-2 pr-6 inline-block">
                <span className="text-sp-gray-500 dark:text-sp-gray-400 text-sm">
                  Member since
                </span>
                <span className="block">
                  {displayDate(new Date(userObject.createdAt))}
                </span>
              </div>
            </div>
          </div>
        </div>
      </BlockElement>
    </>
  );
};

export default Member;
