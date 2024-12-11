"use client";

import {
  getBannerUrlByUuid,
  isBannerColor,
  pfpWithPreview,
} from "@/lib/profileImages";
import ListPictures from "../../components/picture/ListPictures";
import { displayDate } from "@/lib/displayDate";
import ReadMore from "@/app/components/ReadMore";
import SanitizeContent from "@/app/components/SanitizeContent";
import Image from "next/image";
import { blurHashToDataURL } from "@/lib/pixelsToBase64";
import { faPen, faShare } from "@fortawesome/free-solid-svg-icons";
import {
  RoundedButton,
  RoundedButtonLink,
} from "@/app/components/styledComponents/RoundedButton";
import { faCheck, faEnvelope, faLink } from "@fortawesome/free-solid-svg-icons";
import { StyledButton } from "@/app/components/styledComponents/StyledButton";
import Modal from "@/app/components/Modal";
import StyledInput from "@/app/components/styledComponents/StyledInput";
import {
  faBluesky,
  faFacebook,
  faLinkedin,
  faPinterest,
  faReddit,
  faTelegram,
  faThreads,
  faTwitter,
  faWhatsapp,
} from "@fortawesome/free-brands-svg-icons";
import { useEffect, useRef, useState } from "react";

const Member = ({
  userObject,
  sameUserMode,
}: {
  userObject: {
    id: number;
    created_at: Date;
    username: string;
    status: string;
    email: string;
    banner: string;
    banner_preview_hash: string;
    quick_bio: string;
    bio: string;
    home_airport_id: number;
    home_airport_icao: string;
    pfp: string;
    pfp_preview_hash: string;
  };
  sameUserMode: boolean;
}) => {
  const [shareModal, setShareModal] = useState(false);
  const [displayLinkCopiedMessage, setDisplayLinkCopiedMessage] =
    useState(false);
  const urlInputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (displayLinkCopiedMessage) {
      const timer = setTimeout(() => setDisplayLinkCopiedMessage(false), 1000);
      return () => clearTimeout(timer);
    }
  }, [displayLinkCopiedMessage]);

  return (
    <>
      <Modal isOpen={shareModal} setIsOpen={setShareModal}>
        <h2>Share</h2>
        <div className="my-4">
          <StyledInput
            ref={urlInputRef}
            label="Address"
            className="block"
            type="text"
            placeholder="URL"
            id={`URL-${userObject.username}`}
            name="URL"
            value={`https://app.simpictures.com/picture/${userObject.username}`}
            icon={faLink}
            onFocus={(e) => {
              e.target.select();
              navigator.clipboard.writeText(
                `https://app.simpictures.com/member/${userObject.username}`,
              );
              setDisplayLinkCopiedMessage(true);
            }}
            inputMode="none"
            noBottomMargin
          />
          <div className="h-2">
            {displayLinkCopiedMessage && (
              <span className="text-greener font-bold">Link copied!</span>
            )}
          </div>
          <div className="mt-4 mb-2">
            <label className="block">Share</label>
          </div>
          <div className="flex gap-2 md:gap-4 flex-wrap">
            <RoundedButtonLink
              href={`https://www.facebook.com/sharer/sharer.php?u=${`https://app.simpictures.com/picture/${userObject.username}`}`}
              isExternal
              icon={faFacebook}
            />
            <RoundedButtonLink
              href={`https://bsky.app/intent/compose?text=Check%20this%20out!%20${`https://app.simpictures.com/picture/${userObject.username}`}`}
              isExternal
              icon={faBluesky}
            />
            <RoundedButtonLink
              href={`https://twitter.com/intent/tweet?url=${`https://app.simpictures.com/picture/${userObject.username}`}&text=Check%20this%20out!`}
              isExternal
              icon={faTwitter}
            />
            <RoundedButtonLink
              href={`https://threads.net/intent/post?text=Check%20this%20out!%20${`https://app.simpictures.com/picture/${userObject.username}`}`}
              isExternal
              icon={faThreads}
            />
            <RoundedButtonLink
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${`https://app.simpictures.com/picture/${userObject.username}`}`}
              isExternal
              icon={faLinkedin}
            />
            <RoundedButtonLink
              href={`https://api.whatsapp.com/send?text=Check%20this%20out:%20${`https://app.simpictures.com/picture/${userObject.username}`}`}
              isExternal
              icon={faWhatsapp}
            />
            <RoundedButtonLink
              href={`https://www.reddit.com/submit?url=${`https://app.simpictures.com/picture/${userObject.username}`}&title=Check%20this%20out!`}
              isExternal
              icon={faReddit}
            />
            <RoundedButtonLink
              href={`https://t.me/share/url?url=${`https://app.simpictures.com/picture/${userObject.username}`}&text=Check%20this%20out!`}
              isExternal
              icon={faTelegram}
            />
            <RoundedButtonLink
              href={`https://pinterest.com/pin/create/button/?url=${`https://app.simpictures.com/picture/${userObject.username}`}&media=${`https://app.simpictures.com/picture/${userObject.username}`}/image.jpg&description=Check%20this%20out!`}
              isExternal
              icon={faPinterest}
            />
            <RoundedButtonLink
              href={`mailto:?subject=Check%20this%20out!&body=I%20found%20this%20beautiful%20picture:%20${`https://app.simpictures.com/picture/${userObject.username}`}`}
              isExternal
              icon={faEnvelope}
            />
            <RoundedButton
              icon={faLink}
              onClick={() => {
                navigator.clipboard.writeText(
                  `https://app.simpictures.com/picture/${userObject.username}`,
                );
                setDisplayLinkCopiedMessage(true);
              }}
            />
          </div>
        </div>
        <StyledButton
          text="Ok"
          icon={faCheck}
          onClick={() => setShareModal(false)}
          buttonClassName="btn btn-blue"
          className="text-white mt-4 inline-block"
        />
      </Modal>
      <div className="">
        {/* <MemberData user={JSON.stringify(userObject)} sameUserMode={sameUserMode} /> */}
        <div className="block-element with-border mb-6">
          <div className="relative z-[0]">
            <div className="relative">
              <div
                className={`w-full aspect-[2.5/1] bg-cover bg-center relative rounded-[11px] overflow-hidden`}
                style={
                  isBannerColor(userObject.banner)
                    ? { backgroundColor: userObject.banner }
                    : undefined
                }
              >
                <div
                  className={`absolute inset-0 bg-gradient-to-t z-[2] ${isBannerColor(userObject.banner) ? "from-black/20" : "from-black/30"} via-transparent`}
                ></div>
                {!isBannerColor(userObject.banner) && (
                  <Image
                    fill
                    src={getBannerUrlByUuid(userObject.banner)}
                    alt="User's banner"
                    {...(userObject.banner_preview_hash && {
                      placeholder: "blur",
                      blurDataURL: blurHashToDataURL(
                        userObject.banner_preview_hash,
                      ),
                    })}
                  />
                )}
              </div>
              <div className="absolute bottom-[-50px] flex items-center text-white w-full px-8 z-[5]">
                <div className="w-[125px] h-[125px] lg:w-[200px] lg:h-[200px] relative inline-block align-top mx-auto lg:ml-0 lg:mr-6">
                  <Image
                    {...pfpWithPreview(
                      userObject.pfp,
                      userObject.pfp_preview_hash,
                    )}
                    fill
                    alt="profile picture"
                    quality={100}
                    className="border-8 border-white dark:border-bw1 rounded-full"
                  />
                </div>
                <div className="mr-auto lg:inline-block hidden">
                  <h1 className="text-3xl font-bold mb-1">
                    {userObject.username}
                  </h1>
                  <span className="block">{userObject.quick_bio}</span>
                </div>
                {/*             <div className="hidden xl:inline-block">
                  <div className="inline-block text-center w-24">
                    <span className="block text-2xl font-extrabold">4</span>
                    <span className="block">Followers</span>
                  </div>
                  <div className="inline-block text-center w-24">
                    <span className="block text-2xl font-extrabold">4</span>
                    <span className="block">Following</span>
                  </div>
                  <div className="inline-block text-center w-24">
                    <span className="block text-2xl font-extrabold">4</span>
                    <span className="block">Posts</span>
                  </div>
                </div> */}
              </div>
            </div>
            <div className="px-3 sm:px-6 py-2 relative z-[5] text-right w-full">
              {!sameUserMode && (
                <div className="hidden xl:inline-block relative w-auto text-left align-top">
                  {/*                 <FontAwesomeIcon
                    icon={faPlus}
                    className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                    color="white"
                  />
                  <Link href="/auth/sign-up/" className="btn btn-blue w-full">
                    Follow
                  </Link> */}
                </div>
              )}
              {sameUserMode && (
                <div className="w-10 ml-2 text-center text-sm inline-flex flex-col gap-1">
                  <RoundedButtonLink icon={faPen} href="/settings" />
                  <span className="text-xs w-10 text-color-secondary align-middle">
                    Edit
                  </span>
                </div>
              )}
              <div className="w-10 ml-2 text-center text-sm inline-flex flex-col gap-1">
                <RoundedButton
                  icon={faShare}
                  onClick={() => {
                    setShareModal(true);
                  }}
                />
                <span className="text-xs w-10 text-color-secondary align-middle">
                  Share
                </span>
              </div>
              {/*             <div className="inline-block relative w-auto text-left align-top">
                <RoundedButton icon={faEllipsis} onClick={() => setDropDownMenu(!dropDownMenu)} className="ml-3" />
                <StyledDropwdownMenu showMenu={dropDownMenu} setShowMenu={setDropDownMenu}>
                  { sameUserMode && (
                    <StyledDropdownMenuLinkOption showMenu={dropDownMenu} setShowMenu={setDropDownMenu} href="/settings/profile" icon={faPen} text="Edit profile" className="md:hidden" />
                  )}
                </StyledDropwdownMenu>
              </div> */}
            </div>
            {/* Mobile version divs */}
            <div className="md:mt-0 px-6 sm:px-12 pb-4 xl:pr-[15%]">
              <div className="inline-block align-top w-full">
                <div className="block lg:hidden pb-3 text-center">
                  <h1 className="text-3xl font-bold mb-1">
                    {userObject.username}
                  </h1>
                  <span className="block">{userObject.quick_bio}</span>
                </div>
                {/*               <div className="xl:hidden flex justify-center pb-6">
                  <div className="inline-block text-center w-24">
                    <span className="block text-2xl font-extrabold">4</span>
                    <span className="block">Followers</span>
                  </div>
                  <div className="inline-block text-center w-24">
                    <span className="block text-2xl font-extrabold">4</span>
                    <span className="block">Following</span>
                  </div>
                  <div className="inline-block text-center w-24">
                    <span className="block text-2xl font-extrabold">4</span>
                    <span className="block">Posts</span>
                  </div>
                </div> */}
                {sameUserMode ? (
                  ""
                ) : (
                  <div className="text-center">
                    {/*                   <div className="inline-block xl:hidden relative w-auto text-left align-top mb-6">
                      <FontAwesomeIcon
                        icon={faPlus}
                        className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                        color="white"
                      />
                      <Link href="/auth/sign-up/" className="btn btn-blue w-full">
                        Follow
                      </Link>
                    </div> */}
                  </div>
                )}
                {/* Mobile version divs END */}
                {userObject.bio && (
                  <div className="pb-4">
                    <span className="text-color-secondary text-sm">Bio</span>
                    <div style={{ whiteSpace: "pre-wrap" }} className="mt-1">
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
                  <span className="text-color-secondary text-sm">
                    Member since
                  </span>
                  <br />
                  <span>{displayDate(new Date(userObject.created_at))}</span>
                </div>
                {userObject.home_airport_icao ? (
                  <div className="pb-2 pr-6 inline-block">
                    <span className="text-color-secondary text-sm">
                      Based in
                    </span>
                    <br />
                    <span>{userObject.home_airport_icao}</span>
                  </div>
                ) : (
                  ""
                )}
              </div>
            </div>
          </div>
        </div>
        <ListPictures
          filter={JSON.stringify({ user_id: userObject.id })}
          isPublished="all"
        />
      </div>
    </>
  );
};

export default Member;
