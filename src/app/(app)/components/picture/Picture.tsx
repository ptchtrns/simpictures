"use client";

import ImageDisplay from "./ImageDisplay";
import Image from "next/image";
import Link from "next/link";
import { useContext, useEffect, useRef, useState } from "react";
import clsx from "clsx";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEllipsis,
  faHeart,
  faCopy,
  faCheck,
  faShare,
  faDownload,
  faArrowRight,
  faMedal,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { faHeart as regularFaHeart } from "@fortawesome/free-regular-svg-icons";

import ListComments from "./comments/ListComments";
import {
  RoundedButton,
  RoundedButtonDiv,
} from "@/app/components/styledComponents/RoundedButton";
import {
  StyledDropwdownMenu,
  StyledDropdownMenuButtonOption,
} from "@/app/components/styledComponents/Dropdown";
import PictureSkeleton from "./PictureSkeleton";

import locationPrefixConverter from "@/lib/locationPrefixConverter";
import convertZuluToFullTime from "@/lib/convertMinutesToReadableTime";
import { pgFullPicture } from "@/app/types/data/pgPicture";
import { displayDate } from "@/lib/displayDate";
import { debounce } from "@/lib/debounce";
import { pfpWithPreview } from "@/lib/profileImages";
import Modal from "@/app/components/Modal";
import { StyledButton } from "@/app/components/styledComponents/StyledButton";
import ReadMore from "@/app/components/ReadMore";
import useClickOutside from "@/lib/useClickOutside";
import { StyledLink } from "@/app/components/styledComponents/StyledLink";
import downloadFile from "@/lib/downloadFile";
import SanitizeContent from "@/app/components/SanitizeContent";
import { AuthContext } from "../AuthWrapper";
import useOnScreen from "@/lib/useOnScreen";
import ShareLinkComponent from "@/app/components/ShareLinkComponent";
import { PicturesContext } from "./ListPictures";
import ImageFullscreen from "./ImageFullscreen";
import axios from "axios";
import { ModalContext } from "@/app/components/ModalWrapper";
import { useInViewAnimation } from "@/lib/useInViewAnimation";
import { mergeRefs } from "@/lib/mergeRefs";

/**
 * A normal component of picture
 *
 * @param param0
 * @returns
 */

export default function PictureView({
  id,
  image,
  aspectRatio,
  previewHash,
  initialAnimation = "slideInUp",
}: {
  id: number;
  image: string;
  aspectRatio: string;
  previewHash: string;
  initialAnimation?: "slideInUp" | "fadeIn" | "none";
}) {
  const { user } = useContext(AuthContext);
  const { fullPictureInfo, setFullPictureInfo } = useContext(PicturesContext);
  const { resetModals } = useContext(ModalContext);

  const ref = useRef<HTMLDivElement>(null);
  const isVisible = useOnScreen(ref);

  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<pgFullPicture | null>();
  const [likesNumber, setLikesNumber] = useState<number>(0);
  const [isLiked, setIsLiked] = useState<boolean>(false);
  const [dropDownMenu, setDropDownMenu] = useState<boolean>(false);
  const [attributionModal, setAttributionModal] = useState<boolean>(false);
  const [confirmHighlightModal, setConfirmHighlightModal] =
    useState<boolean>(false);
  const [likesModal, setLikesModal] = useState<boolean>(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [isHighlighted, setIsHighlighted] = useState(false);
  const [showHeart, setShowHeart] = useState(false);

  const menuButtonRef = useRef(null);
  const menuRef = useRef(null);
  useClickOutside(() => setDropDownMenu(false), [menuButtonRef, menuRef]);
  const { ref: inViewRef, isVisible: inViewVisible } =
    useInViewAnimation<HTMLDivElement>();

  const urlInputRef = useRef<HTMLInputElement>(null);

  const [displayLinkCopiedMessage, setDisplayLinkCopiedMessage] =
    useState<boolean>(false);

  useEffect(() => {
    if (displayLinkCopiedMessage) {
      const timer = setTimeout(() => setDisplayLinkCopiedMessage(false), 1000);
      return () => clearTimeout(timer);
    }
  }, [displayLinkCopiedMessage]);

  useEffect(() => {
    return () => resetModals(); // will be bugged on react strict mode (aka npm run dev)
  }, [resetModals]);

  useEffect(() => {
    const fetch = async () => {
      const pictureInfo = fullPictureInfo.find((p) => p.id == id);
      if (pictureInfo) {
        setLikesNumber(pictureInfo.like_count ? pictureInfo.like_count : 0);
        setData(pictureInfo);
        setIsLiked(pictureInfo.is_liked);
        setIsHighlighted(pictureInfo.is_highlighted);
        setLoading(false);
      }
    };
    try {
      if (isVisible && !data) fetch();
    } catch (e) {
      console.log("Screenshot data fetching problem: " + e);
    }
  }, [id, isVisible, data, fullPictureInfo]);

  useEffect(() => {
    if (urlInputRef.current) {
      urlInputRef.current.focus();
    }
  }, [attributionModal]);

  const handleLikeClick = useRef<() => void>(null);

  useEffect(() => {
    handleLikeClick.current = debounce(
      async () => {
        if (!data || !user) return;
        // Set assumed like info
        let assumedIsLikeAdded = isLiked;
        let assumedLikeCount = likesNumber;
        setIsLiked((prevIsLiked) => {
          assumedIsLikeAdded = !prevIsLiked;
          setLikesNumber((prevLikesNumber) => {
            assumedLikeCount = assumedIsLikeAdded
              ? Number(prevLikesNumber) + 1
              : Number(prevLikesNumber) - 1;
            return assumedLikeCount;
          });
          return assumedIsLikeAdded;
        });
        setFullPictureInfo((prev) =>
          prev.map((p) => {
            if (p.id === id) {
              return {
                ...p,
                is_liked: assumedIsLikeAdded,
                like_count: assumedLikeCount,
              };
            }
            return p;
          }),
        );
        // Make request
        const result = await axios.post<{ action: "removed" | "added" }>(
          `/api/v1/picture/${data.id}/like`,
        );
        if (result.status !== 200) {
          if (!assumedIsLikeAdded) {
            setIsLiked(true);
            setLikesNumber((likesNumber) => Number(likesNumber) + 1);
            setFullPictureInfo((prev) =>
              prev.map((p) => {
                if (p.id === id) {
                  return {
                    ...p,
                    is_liked: true,
                    like_count: p.like_count + 1,
                  };
                }
                return p;
              }),
            );
          } else if (assumedIsLikeAdded) {
            setIsLiked(false);
            setLikesNumber((likesNumber) => Number(likesNumber) - 1);
            setFullPictureInfo((prev) =>
              prev.map((p) => {
                if (p.id === id) {
                  return {
                    ...p,
                    is_liked: false,
                    like_count: p.like_count - 1,
                  };
                }
                return p;
              }),
            );
          }
          return;
        }
        // If actual update is different than assumed, correct accordingly
        if (result.data.action === "added" && !assumedIsLikeAdded) {
          setIsLiked(true);
          setLikesNumber((likesNumber) => Number(likesNumber) + 2);
          setFullPictureInfo((prev) =>
            prev.map((p) => {
              if (p.id === id) {
                return {
                  ...p,
                  is_liked: true,
                  like_count: p.like_count + 2,
                };
              }
              return p;
            }),
          );
        } else if (result.data.action === "removed" && assumedIsLikeAdded) {
          setIsLiked(false);
          setLikesNumber((likesNumber) => Number(likesNumber) - 2);
          setFullPictureInfo((prev) =>
            prev.map((p) => {
              if (p.id === id) {
                return {
                  ...p,
                  is_liked: false,
                  like_count: p.like_count - 2,
                };
              }
              return p;
            }),
          );
        }
        // Update the list of users, who liked the picture
        setFullPictureInfo((prev) =>
          prev.map((p) => {
            if (p.id === data.id) {
              let updatedUsers: typeof p.liked_users;
              if (result.data.action === "added") {
                // Add user if not already in the list
                const exists = p.liked_users.some((u) => u.id == user.id);
                updatedUsers = exists
                  ? p.liked_users
                  : [...p.liked_users, user];
              } else {
                // Remove user from the list
                updatedUsers = p.liked_users.filter((u) => u.id != user.id);
              }

              return {
                ...p,
                liked_users: updatedUsers,
              };
            }
            return p;
          }),
        );
      },
      500,
      true,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const handleDoubleClick = () => {
    if(!isLiked) handleLikeClick.current?.()
    setShowHeart(true);

    // Hide the heart after animation
    setTimeout(() => setShowHeart(false), 800); // match animation duration
  }

  return (
    <>
      {!loading && data && (
        <>
          <Modal isOpen={attributionModal} setIsOpen={setAttributionModal}>
            <h2>Share</h2>
            <div className="w-full lg:w-[80%] mx-auto mb-4 mt-6">
              <ImageDisplay
                image={data.image}
                alt={`${data.aircraft_registration || data.aircraft_code} ${locationPrefixConverter(data.location_prefix)} ${data.location_airport_icao ?? data.location_string}, screenshot by ${data.user_username}`}
                aspectRatio={data.aspect_ratio}
                previewHash={previewHash}
              />
            </div>
            <div className="mt-4">
              <ShareLinkComponent
                id={id.toString()}
                url={`https://simpictures.com/picture/${data.id}`}
                shareText="Check out this picture!"
              />
            </div>
            <h3 className="mb-2 mt-5">License information</h3>
            {data.usage_outside && (
              <>
                <p className="my-1">
                  The image may be copied and distributed for any purpose,
                  including commercial use, provided attribution is given. Learn
                  more about this license here:{" "}
                  <StyledLink
                    withIcon
                    href="https://creativecommons.org/licenses/by-nd/4.0/"
                    isExternal
                  >
                    Creative Commons BY-ND 4.0
                  </StyledLink>
                  .
                </p>
                <p className="my-1">
                  If you remix, transform, or build upon the image, you may not
                  distribute the modified material. Attribution is required, but
                  the use of the image does not imply endorsement by the author.
                </p>
                <p className="my-1">
                  Here is an example of how you can attribute the author under
                  this license:
                </p>
                <p className="my-1 text-sm">
                  <i>
                    Picture by {data.user_username} on
                    https://simpictures.com/member/{data.user_username},
                    licensed under Creative Commons BY-ND
                    (https://creativecommons.org/licenses/by-nd/4.0/).
                  </i>
                </p>
              </>
            )}
            {!data.usage_outside && (
              <>
                <p className="my-1">
                  This image cannot be copied or redistributed without the
                  author&apos;s explicit permission. Sharing the URL to the
                  image on the website is allowed.
                </p>
              </>
            )}
            {data.usage_outside && (
              <>
                <h3 className="mb-2 mt-5">Download</h3>
                <StyledButton
                  onClick={() =>
                    downloadFile(
                      `https://d1ikoftgz8tdc3.cloudfront.net/${data.image}.jpg`,
                      `Picture by ${data.user_username}.jpg`,
                    )
                  }
                  icon={faDownload}
                  text="Download"
                  buttonClassName="btn btn-green"
                  className="text-white my-2"
                />
                <p className="my-1">
                  Please read license information before downloading this image.
                </p>
              </>
            )}
            {user && user.status === "moderator" && (
              <>
                <h3 className="mb-2 mt-5">Info for screeners</h3>
                <p className="my-1">
                  Download link:{" "}
                  <StyledLink
                    isExternal
                    withIcon
                    href={`https://d1ikoftgz8tdc3.cloudfront.net/${data.image}.jpg`}
                  >
                    https://d1ikoftgz8tdc3.cloudfront.net/{data.image}.jpg
                  </StyledLink>
                </p>
                {data.moderator_username && (
                  <div className="py-1 flex items-center gap-2">
                    Screened by{" "}
                    <Link
                      href={"/member/" + data.moderator_username}
                      className="inline-flex items-center gap-2 font-bold"
                      onClick={() => resetModals()}
                    >
                      <div className="size-6 inline-block relative">
                        <Image
                          {...pfpWithPreview(
                            data.moderator_pfp ?? "",
                            data.moderator_pfp_preview_hash,
                          )}
                          fill
                          alt="profile picture"
                          quality={100}
                          className="rounded-full"
                        />
                      </div>
                      {data.moderator_username}
                    </Link>
                  </div>
                )}
                <p className="my-1">
                  Users allows sharing on social media:{" "}
                  {data.user_sharing ? "Yes" : "No"}
                </p>
                <p className="my-1">Moderator notes: {data.notes}</p>
              </>
            )}
            <StyledButton
              text="Ok"
              icon={faCheck}
              onClick={() => setAttributionModal(false)}
              buttonClassName="btn btn-blue"
              className="text-white mt-4 inline-block"
            />
          </Modal>
          <Modal
            isOpen={likesModal}
            setIsOpen={setLikesModal}
            isNarrow
            withCloseButton
          >
            <h3>Likes</h3>
            <div className="flex flex-col gap-4 mt-6">
              {(
                fullPictureInfo.find((p) => p.id === data.id)?.liked_users ?? []
              ).length > 0 ? (
                fullPictureInfo
                  .find((p) => p.id === data.id)
                  ?.liked_users.map((user) => (
                    <Link
                      href={`/member/${user.username}`}
                      className="flex gap-4 items-center"
                      key={id + "-like-" + user.id}
                    >
                      <div className="relative size-10 rounded-full">
                        <Image
                          {...pfpWithPreview(user.pfp, user.pfp_preview_hash)}
                          fill
                          alt={user.username + " profile picture"}
                          quality={100}
                          className="rounded-full"
                        />
                      </div>
                      <span>{user.username}</span>
                    </Link>
                  ))
              ) : (
                <p>No likes yet</p>
              )}
            </div>
          </Modal>
          <Modal
            isOpen={confirmHighlightModal}
            setIsOpen={setConfirmHighlightModal}
            isNarrow
            closeOnOutsideClick={false}
          >
            <h2>Confirm Highlight</h2>
            <p>Are you sure you want to highlight this picture?</p>
            <div className="flex justify-end gap-4 mt-4">
              <StyledButton
                text="Cancel"
                icon={faXmark}
                onClick={() => setConfirmHighlightModal(false)} // Close the modal
                buttonClassName="btn btn-red"
                className="text-white"
              />
              <StyledButton
                text="Confirm"
                icon={faCheck}
                onClick={async () => {
                  try {
                    const response = await axios.post(
                      `/api/v1/picture/${data.id}/highlight`,
                    );
                    if (response.status === 200) {
                      setIsHighlighted(true); // Update the state
                      setConfirmHighlightModal(false); // Close the modal
                    }
                  } catch (error) {
                    if (axios.isAxiosError(error) && error.response) {
                      console.error(
                        "Error highlighting picture:",
                        error.response.data.error,
                      );
                    } else {
                      console.error("Unexpected error:", error);
                    }
                  }
                }}
                buttonClassName="btn btn-green"
                className="text-white"
              />
            </div>
          </Modal>
          <ImageFullscreen
            fullscreen={fullscreen}
            setFullscreen={setFullscreen}
            image={data.image}
            alt={`${data.aircraft_registration || data.aircraft_code} ${locationPrefixConverter(data.location_prefix)} ${data.location_airport_icao ?? data.location_string}, screenshot by ${data.user_username}`}
            aspectRatio={data.aspect_ratio}
            previewHash={previewHash}
          />
        </>
      )}
      <div
        className={clsx(
          "block-element with-border mb-4",
          initialAnimation !== "none" && "duration-500 ease-out",
          inViewVisible ? "opacity-100" : "opacity-0",
          initialAnimation === "slideInUp" &&
            (inViewVisible ? "translate-y-0" : "translate-y-4"),
        )}
        id={`picture-${id.toString()}`}
        ref={mergeRefs(ref, inViewRef)}
      >
        {!loading && data ? (
          <>
            <ImageDisplay
              image={data.image}
              alt={`${data.aircraft_registration || data.aircraft_code} ${locationPrefixConverter(data.location_prefix)} ${data.location_airport_icao ?? data.location_string}, screenshot by ${data.user_username}`}
              aspectRatio={data.aspect_ratio}
              previewHash={previewHash}
              onClick={() => setFullscreen(true)}
              onDoubleClick={() => handleDoubleClick()}
              showHeart={showHeart}
            />
            <div className="">
              <div className="px-6 pt-4">
                <div className="relative">
                  <div className="flex flex-col sm:flex-row">
                    <div className="grow">
                      <Link
                        href={`/member/${data.user_username}`}
                        className="inline-flex flex-row group items-center w-fit-con"
                      >
                        <div className="mr-3">
                          <div className="relative w-10 h-10 rounded-full">
                            <Image
                              {...pfpWithPreview(
                                data.user_pfp,
                                data.user_pfp_preview_hash,
                              )}
                              fill
                              alt="profile picture"
                              quality={100}
                              className="rounded-full"
                            />
                          </div>
                        </div>
                        <div>
                          <span className="font-bold block whitespace-nowrap">
                            {data.user_username}
                          </span>
                          <span className="text-color-secondary text-sm block whitespace-nowrap">
                            {displayDate(new Date(data.created_at))}
                          </span>
                        </div>
                      </Link>
                    </div>
                    <div className="flex flex-row w-full mt-4 sm:my-0 justify-between sm:justify-end gap-4">
                      {user ? (
                        <div className="flex items-center cursor-pointer gap-1">
                          <RoundedButton
                            icon={!isLiked ? regularFaHeart : faHeart}
                            className={`${isLiked ? "!text-sp-red-400" : "hover:!text-sp-red-400"}`}
                            onClick={() => handleLikeClick.current?.()}
                          />
                          <span
                            className="leading-10 text-color-secondary px-1 text-sm select-none line-clamp-1 focus-visible:ring"
                            onClick={() => setLikesModal(true)}
                            tabIndex={0}
                          >
                            {likesNumber} Likes
                          </span>
                        </div>
                      ) : (
                        <Link
                          href="/auth/"
                          className="flex items-center cursor-pointer group gap-1"
                        >
                          <RoundedButtonDiv icon={regularFaHeart} />
                          <span className="leading-10 text-color-secondary px-1 text-sm select-none">
                            {likesNumber} Likes
                          </span>
                        </Link>
                      )}
                      <div
                        className="flex items-center cursor-pointer group gap-1"
                        onClick={() => {
                          setAttributionModal(true);
                        }}
                      >
                        <RoundedButton icon={faShare} />
                        <span className="leading-10 text-color-secondary select-none px-1 text-sm">
                          Share
                        </span>
                      </div>
                      <div className="text-center flex relative">
                        <div
                          className="flex items-center cursor-pointer group gap-1"
                          onClick={() =>
                            setDropDownMenu((dropDownMenu) => !dropDownMenu)
                          }
                          ref={menuButtonRef}
                        >
                          <RoundedButton icon={faEllipsis} />
                          <span className="leading-10 text-color-secondary select-none px-1 text-sm ">
                            More
                          </span>
                        </div>
                        <StyledDropwdownMenu
                          showMenu={dropDownMenu}
                          setShowMenu={setDropDownMenu}
                          ref={menuRef}
                        >
                          {user?.status === "moderator" && !isHighlighted && (
                            <StyledDropdownMenuButtonOption
                              showMenu={dropDownMenu}
                              setShowMenu={setDropDownMenu}
                              icon={faMedal}
                              text="Highlight"
                              onClick={() => setConfirmHighlightModal(true)} // Open the confirmation modal
                            />
                          )}
                          <StyledDropdownMenuButtonOption
                            showMenu={dropDownMenu}
                            setShowMenu={setDropDownMenu}
                            icon={faCopy}
                            text="Copy ID"
                            onClick={() => {
                              navigator.clipboard.writeText(data.id.toString());
                            }}
                          />
                        </StyledDropwdownMenu>
                      </div>
                    </div>
                  </div>
                </div>
                <div>
                  <div className="my-3" style={{ whiteSpace: "pre-wrap" }}>
                    {isHighlighted && (
                      <span className="inline-block mb-2 text-sm py-0.5 px-2 bg-sp-gray-100 dark:bg-sp-gray-800 with-border rounded-full mr-1.5">
                        <FontAwesomeIcon
                          className="mr-1 text-sp-gold"
                          icon={faMedal}
                        />
                        Highlighted
                      </span>
                    )}
                    <div
                      className="whitespace-nowrap overflow-hidden text-ellipsis flex items-center text-lg"
                      style={{ display: "inline-flex", width: "100%" }}
                    >
                      <span className="">
                        {locationPrefixConverter(data.location_prefix)}
                        {data.location_airport_icao ? (
                          <>
                            &nbsp;
                            <span>{data.location_airport_icao}</span>
                          </>
                        ) : (
                          <span>&nbsp;{data.location_string}</span>
                        )}
                      </span>
                    </div>
                    <div className="mt-1">
                      {data.description && (
                        <ReadMore maxLines={2}>
                          <SanitizeContent
                            data={data.description as string}
                            className="text-md block"
                          />
                        </ReadMore>
                      )}
                    </div>
                    {data.addons && data.addons.length > 0 && (
                      <div className="mt-3">
                        {data.addons.map(
                          (addon: { id: number; name: string }) => (
                            <button
                              className="inline-block px-2.5 py-0.5 btn-blue rounded-full !font-normal mr-1 mb-1 text-sm"
                              key={id + "-" + addon.id}
                            >
                              {addon.name}
                            </button>
                          ),
                        )}
                      </div>
                    )}
                  </div>
                  <div className="grid lg:grid-cols-2 2xl:grid-cols-3 py-1 gap-2 md:gap-4">
                    {data.departure_airport_icao &&
                      data.arrival_airport_icao && (
                        <div className="with-rounded p-4 bg-sp-gray-100 dark:bg-sp-gray-800 with-border flex flex-col justify-between overflow-hidden">
                          <div className="flex items-center gap-2">
                            <div className="max-w-[40%] overflow-hidden inline-block">
                              <span className="block text-2xl font-bold flex-1">
                                {data.departure_airport_icao}
                              </span>
                              <span className="block text-left text-color-secondary truncate">
                                {data.departure_airport_municipality ||
                                  data.departure_airport_name}
                              </span>
                            </div>
                            <FontAwesomeIcon
                              icon={faArrowRight}
                              className="text-color-secondary px-2"
                            />
                            <div className="max-w-[40%] inline-block">
                              <span className="block text-2xl font-bold flex-1">
                                {data.arrival_airport_icao}
                              </span>
                              <span className="block text-left text-color-secondary truncate">
                                {data.arrival_airport_municipality ||
                                  data.arrival_airport_name}
                              </span>
                            </div>
                          </div>
                          {data.flight_time && data.flight_time > 0 ? (
                            <span className="block">
                              {convertZuluToFullTime(
                                data.flight_time.toString(),
                              )}
                              , {data.flight_distance}nm
                            </span>
                          ) : (
                            <></>
                          )}
                        </div>
                      )}
                    <div className="with-rounded p-4 bg-sp-gray-100 dark:bg-sp-gray-800 with-border flex flex-col justify-evenly overflow-hidden">
                      {data.aircraft_registration && (
                        <>
                          <span className="text-xl font-bold block">
                            {data.aircraft_registration}
                          </span>{" "}
                        </>
                      )}
                      <span className="text-xl font-bold block">
                        {data.aircraft_name}
                      </span>
                      <span className="block text-color-secondary">
                        for {data.flightsim_name}
                      </span>
                    </div>
                    <div className="with-rounded p-4 bg-sp-gray-100 dark:bg-sp-gray-800 with-border flex flex-col justify-evenly overflow-hidden">
                      {data.callsign && (
                        <>
                          {data.airline_callsign && (
                            <span className="text-color-secondary block">
                              {data.airline_callsign}
                            </span>
                          )}
                          <span className="text-xl font-bold">
                            {data.callsign}{" "}
                            {data.flight_number && `(${data.flight_number})`}
                          </span>
                        </>
                      )}
                      <span className="block">
                        {(data.airline_name &&
                          `Operated by ${data.airline_name}`) ??
                          "Private operator"}
                      </span>
                    </div>
                  </div>
                  <div className="py-1">
                    <span className="text-color-secondary text-sm">
                      All trademarks and product names mentioned are the
                      property of their respective owners and are not affiliated
                      with SimPictures.
                    </span>
                  </div>
                </div>
              </div>
              <ListComments
                pictureId={data.id}
                commentsNumber={data.comment_count}
              />
            </div>
          </>
        ) : (
          <>
            <PictureSkeleton
              image={image}
              aspectRatio={aspectRatio}
              previewHash={previewHash}
            />
          </>
        )}
      </div>
    </>
  );
}
