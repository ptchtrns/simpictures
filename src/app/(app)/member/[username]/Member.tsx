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
import { faEllipsis, faPen, faShare } from "@fortawesome/free-solid-svg-icons";
import {
  RoundedButton,
  RoundedButtonDiv,
  RoundedButtonLink,
} from "@/app/components/styledComponents/RoundedButton";
import { faCheck } from "@fortawesome/free-solid-svg-icons";
import { StyledButton } from "@/app/components/styledComponents/StyledButton";
import Modal from "@/app/components/Modal";
import {
  createContext,
  Dispatch,
  SetStateAction,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { pgUser } from "@/app/types/data/pgUser";
import ShareLinkComponent from "@/app/components/ShareLinkComponent";
import MemberTabs from "./MemberTabs";
import { AuthContext } from "../../components/AuthWrapper";
import Link from "next/link";
import { StyledDropdownMenuButtonOption, StyledDropdownMenuLinkOption, StyledDropwdownMenu } from "@/app/components/styledComponents/Dropdown";
import useClickOutside from "@/lib/useClickOutside";

export const MemberTabsContext = createContext<{
  listOption: "newest" | "highlighted" | "unpublished";
  setListOption: Dispatch<
    SetStateAction<"newest" | "highlighted" | "unpublished">
  >;
  listStyle: "list" | "masonry";
  setListStyle: Dispatch<SetStateAction<"list" | "masonry">>;
  triggerResetFetch: () => void;
  showUnpublished: boolean;
}>({
  listStyle: "masonry",
  setListStyle: () => {},
  listOption: "newest",
  setListOption: () => {},
  triggerResetFetch: () => {},
  showUnpublished: false,
});

const Member = ({
  userObject,
  sameUserMode,
}: {
  userObject: pgUser;
  sameUserMode: boolean;
}) => {
  const [shareModal, setShareModal] = useState(false);
  const [displayLinkCopiedMessage, setDisplayLinkCopiedMessage] =
    useState(false);
  const [displayMoreDropdown, setDisplayMoreDropdown] = useState(false);
  const menuButtonRef = useRef(null);
  const menuRef = useRef(null);
  useClickOutside(() => setDisplayMoreDropdown(false), [menuButtonRef, menuRef]);
  
  useEffect(() => {
    if (displayLinkCopiedMessage) {
      const timer = setTimeout(() => setDisplayLinkCopiedMessage(false), 1000);
      return () => clearTimeout(timer);
    }
  }, [displayLinkCopiedMessage]);

  const [listOption, setListOption] = useState<
    "newest" | "highlighted" | "unpublished"
  >("newest");
  const [listStyle, setListStyle] = useState<"list" | "masonry">("masonry");

  const resetFetchRef = useRef<() => void>(() => {});
  const firstRender = useRef(true);

  const handleResetFetch = (resetFetch: () => void) => {
    resetFetchRef.current = resetFetch;
  };

  const triggerResetFetch = () => {
    if (resetFetchRef.current) {
      resetFetchRef.current();
    }
  };

  const user = useContext(AuthContext).user;

  useEffect(() => {
    const defaultPictureListOptions = () => {
      const pictureListStyle = localStorage.getItem("pictureListStyle");
      if (!pictureListStyle) {
        localStorage.setItem("pictureListStyle", "masonry");
      } else if (pictureListStyle === "masonry") setListStyle("masonry");
      else if (pictureListStyle === "list") {
        setListStyle("list");
      }
    };

    defaultPictureListOptions();
  }, []);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false; // skip the first run
      return;
    }

    if (listStyle === "masonry")
      localStorage.setItem("pictureListStyle", "masonry");
    else if (listStyle === "list")
      localStorage.setItem("pictureListStyle", "list");
  }, [listStyle]);

  return (
    <>
      <Modal isOpen={shareModal} setIsOpen={setShareModal}>
        <h2>Share</h2>
        <div className="my-4">
          <ShareLinkComponent
            id={`member`}
            url={`https://simpictures.com/member/${userObject.username}`}
            shareText={`Check out ${userObject.username} on SimPictures!`}
          />
        </div>
        <StyledButton
          text="Ok"
          icon={faCheck}
          onClick={() => setShareModal(false)}
          buttonClassName="btn btn-blue"
          className="text-white mt-4 inline-block"
        />
      </Modal>
      <div>
        <div className="block-element with-border">
          <div className="relative z-0">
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
                    className="border-8 border-white dark:border-sp-gray-700 rounded-full"
                  />
                </div>
                <div className="lg:flex hidden flex-col gap-1">
                  <h1 className="text-3xl font-bold">
                    {userObject.username}
                  </h1>
                  <span className="block">{userObject.quick_bio}</span>
                </div>
              </div>
            </div>
            <div className="flex z-[5] gap-4 px-3 sm:px-6 my-4 relative justify-end">
              {sameUserMode && (
                <Link href="/settings" className="hidden md:flex items-center cursor-pointer group gap-1">
                  <RoundedButtonDiv icon={faPen} />
                  <span className="block leading-10 text-color-secondary select-none px-1 text-sm">
                    Edit
                  </span>
                </Link>
              )}
              <div
                className="hidden md:flex items-center cursor-pointer group gap-1"
                onClick={() => {
                  setShareModal(true);
                }}
              >
                <RoundedButton icon={faShare} />
                <span className="block leading-10 text-color-secondary select-none px-1 text-sm">
                  Share
                </span>
              </div>
              <div className="block md:hidden">
                <div
                  className="flex items-center cursor-pointer group gap-1"
                  onClick={() => {
                    setDisplayMoreDropdown(prev => !prev);
                  }}
                  ref={menuButtonRef}
                >
                  <RoundedButton icon={faEllipsis} />
                  <span className="block leading-10 text-color-secondary select-none px-1 text-sm">
                    More
                  </span>
                </div>
                <StyledDropwdownMenu showMenu={displayMoreDropdown} setShowMenu={setDisplayMoreDropdown} ref={menuRef}>
                  {sameUserMode && (
                    <StyledDropdownMenuLinkOption
                      showMenu={displayMoreDropdown}
                      setShowMenu={setDisplayMoreDropdown}
                      href="/settings"
                      icon={faPen}
                      text="Edit"
                    />
                  )}
                  <StyledDropdownMenuButtonOption
                    showMenu={displayMoreDropdown}
                    setShowMenu={setDisplayMoreDropdown}
                    icon={faShare}
                    text="Share"
                    onClick={() => {
                      setShareModal(true);
                    }}
                  />
                </StyledDropwdownMenu>
              </div>
            </div>
            <div className="px-6 sm:px-12 pb-4 xl:pr-[15%]">
              <div className="inline-block align-top w-full">
                {/* Mobile version divs */}
                <div className="flex flex-col items-center lg:hidden pb-3">
                  <h1 className="text-3xl font-bold mb-1">
                    {userObject.username}
                  </h1>
                  <span className="block">{userObject.quick_bio}</span>
                </div>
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
                  <span className="block">{displayDate(new Date(userObject.created_at))}</span>
                </div>
                {userObject.home_airport_icao && (
                  <div className="pb-2 pr-6 inline-block">
                    <span className="text-color-secondary text-sm">
                      Based in
                    </span>
                    <span className="block">{userObject.home_airport_icao}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
        <MemberTabsContext.Provider
          value={{
            listOption,
            setListOption,
            listStyle,
            setListStyle,
            triggerResetFetch,
            showUnpublished: user?.status === "moderator" || sameUserMode,
          }}
        >
          <MemberTabs />
          <ListPictures
            initialPage={"/member/" + userObject.username}
            filter={JSON.stringify({ user_id: userObject.id })}
            isPublished={
              listOption === "unpublished" ? "unpublished" : "published"
            }
            listStyle={listStyle}
            setListStyle={setListStyle}
            highlighted={listOption === "highlighted"}
            onResetFetch={handleResetFetch}
            initialMetadata={{
              title: userObject.username + " - SimPictures",
              description: userObject.quick_bio,
              keywords: [
                userObject.username,
                "profile",
                userObject.quick_bio,
                userObject.home_airport_icao,
              ],
              openGraph: {
                type: "profile",
                images: [
                  ...(userObject.pfp
                    ? [
                        {
                          url: `https://d857qi8ux23to.cloudfront.net/${userObject.pfp}.jpg`,
                          type: "image/jpeg",
                          width: 300,
                          height: 300,
                          alt: `${userObject.username} profile picture`,
                        },
                      ]
                    : []),
                ],
                username: userObject.username,
                title: userObject.username,
                description: userObject.quick_bio,
                url: "https://simpictures.com/member/" + userObject.username, // Replace with the actual URL
                siteName: "SimPictures",
                locale: "en_US",
              },
            }}
            initialViewport={{
              themeColor: "#1DA4DE",
            }}
          />
        </MemberTabsContext.Provider>
      </div>
    </>
  );
};

export default Member;
