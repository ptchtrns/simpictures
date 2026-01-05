"use client";

import ImageDisplay from "../pictureRefactored/PictureDisplay";
import Image from "next/image";
import Link from "next/link";
import { useContext, useEffect, useRef, useState } from "react";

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

import ListComments from "../comments/ListComments";
import {
  RoundedButton,
  RoundedButtonDiv,
} from "@/components/common/RoundedButton";
import {
  StyledDropwdownMenu,
  StyledDropdownMenuButtonOption,
} from "@/components/common/Dropdown";
import PictureSkeleton from "./PictureSkeleton";

import locationTypeConverter from "@/lib/utils/locationTypeConverter";
import convertZuluToFullTime from "@/lib/utils/convertMinutesToReadableTime";
import { pgFullPicture } from "@/app/types/data/pgPicture";
import { displayDate } from "@/lib/utils/displayDate";
import { debounce } from "@/lib/utils/debounce";
import { pfpWithPreview } from "@/lib/utils/profileImages";
import Modal from "@/components/common/Modal";
import { Button } from "@/components/common/Button";
import ReadMore from "@/components/common/ReadMore";
import useClickOutside from "@/hooks/useClickOutside";
import { ThemedLink } from "@/components/common/ThemedLink";
import downloadFile from "@/lib/utils/downloadFile";
import SanitizeContent from "@/components/common/SanitizeContent";
import { AuthContext } from "@/components/feature/auth/AuthWrapper";
import useOnScreen from "@/hooks/useOnScreen";
import ShareLinkComponent from "@/components/common/ShareLinkComponent";
import { PicturesContext } from "./ListPictures";
import ImageFullscreen from "./ImageFullscreen";
import axios from "axios";
import { ModalContext } from "@/components/common/ModalWrapper";
import { LoadingAnimationCircle } from "@/components/common/LoadingAnimation";
import BlockElement from "@/components/common/BlockElement";
import { LabelDiv } from "@/components/common/Label";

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
  disableBlockElementStyles = false,
}: {
  id: number;
  image: string;
  aspectRatio: string;
  previewHash: string;
  disableBlockElementStyles?: boolean;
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
  const isLikedRef = useRef(false);
    useEffect(() => {
    isLikedRef.current = isLiked;
  }, [isLiked]);
  const [dropDownMenu, setDropDownMenu] = useState<boolean>(false);
  const [attributionModal, setAttributionModal] = useState<boolean>(false);
  const [confirmHighlightModal, setConfirmHighlightModal] =
    useState<boolean>(false);
  const [likesModal, setLikesModal] = useState<boolean>(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [isHighlighted, setIsHighlighted] = useState(false);
  const [highlightInProgress, setHighlightInProgress] = useState(false);
  const [showHeart, setShowHeart] = useState(false);

  const menuButtonRef = useRef(null);
  const menuRef = useRef(null);
  useClickOutside(() => setDropDownMenu(false), [menuButtonRef, menuRef]);

  useEffect(() => {
    return () => resetModals(); // will be bugged on react strict mode (aka npm run dev)
  }, [resetModals]);

  useEffect(() => {
    const fetch = async () => {
      const pictureInfo = fullPictureInfo.find((p) => p.id == id);
      if (pictureInfo) {
        setLikesNumber(pictureInfo.like_count ? Number(pictureInfo.like_count) : 0);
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

  const handleLikeClick = useRef<() => void>(null);

  useEffect(() => {
    const updateLikes = (action: "add" | "remove", flip?: boolean) => {
      if (!user) return;
  
      setLikesNumber(prev => action === "add" ? prev + (flip ? 2 : 1) : prev - (flip ? 2 : 1));
  
      setFullPictureInfo(prev =>
        prev.map(p => {
          if (p.id == id) {
            const currentUser = {
              id: user.id,
              username: user.username,
              pfp: user.pfp,
              pfp_preview_hash: user.pfp_preview_hash,
            }
            const updatedUsers =
              action === "add"
                ? [...p.liked_users.filter(u => u.id != currentUser.id), currentUser]
                : p.liked_users.filter(u => u.id != currentUser.id);
  
            const delta = flip ? 2 : 1;
            return {
              ...p,
              is_liked: action === "add",
              like_count: Number(p.like_count ?? 0) + (action === "add" ? delta : -delta),
              liked_users: updatedUsers,
            };
          }
          return p;
        })
      );
      setIsLiked(action === "add");
    };

    handleLikeClick.current = debounce(
      async () => {
        if (!data || !user) return;
        // Set assumed like info
        const assumedIsLikeAdded = !isLikedRef.current;
        updateLikes(assumedIsLikeAdded ? "add" : "remove");
        // Make request
        const result = await axios.post<{ action: "removed" | "added" }>(
          `/api/v1/picture/${data.id}/like`,
        );
        if (result.status !== 200) {
          updateLikes(assumedIsLikeAdded ? "remove" : "add");
          return;
        }
        // If actual update is different than assumed, correct accordingly
        if (result.data.action === "added" && !assumedIsLikeAdded) {
          updateLikes("add", true);
        } else if (result.data.action === "removed" && assumedIsLikeAdded) {
          updateLikes("remove", true);
        }
      },
      500,
      true,
    );
  }, [data, user, id, setFullPictureInfo]);

  const handleDoubleClick = () => {
    if (!user) return;
    if (!isLiked) handleLikeClick.current?.();
    setShowHeart(true);

    // Hide the heart after animation
    setTimeout(() => setShowHeart(false), 800); // match animation duration
  };

  return (
    <>
      {!loading && data && (
        <>
          <Modal isOpen={attributionModal} setIsOpen={setAttributionModal}>
            <h2>Share</h2>
            <div className="w-full lg:w-[80%] mx-auto mb-4 mt-6">
              <ImageDisplay
                image={data.image}
                alt={`${data.aircraft_registration || data.aircraft_code} ${locationTypeConverter(data.location_prefix)} ${data.location_airport_icao ?? data.location_string}, screenshot by ${data.user_username}`}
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
                  <ThemedLink
                    withIcon
                    href="https://creativecommons.org/licenses/by-nd/4.0/"
                    isExternal
                  >
                    Creative Commons BY-ND 4.0
                  </ThemedLink>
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
                <Button
                  onClick={() =>
                    downloadFile(
                      `https://d1ikoftgz8tdc3.cloudfront.net/${data.image}.jpg`,
                      `Picture by ${data.user_username}.jpg`,
                    )
                  }
                  icon={faDownload}
                  text="Download"
                  variant="green"
                  className="my-2"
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
                  <ThemedLink
                    isExternal
                    withIcon
                    href={`https://d1ikoftgz8tdc3.cloudfront.net/${data.image}.jpg`}
                  >
                    https://d1ikoftgz8tdc3.cloudfront.net/{data.image}.jpg
                  </ThemedLink>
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
            <Button
              text="Ok"
              icon={faCheck}
              onClick={() => setAttributionModal(false)}
              variant="blue"
              className="mt-4"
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
            {highlightInProgress && (
              <div className="absolute top-0 right-0 bottom-0 left-0 bg-sp-gray-200/75 dark:bg-sp-gray-600/75 z-10 flex flex-col gap-4 items-center justify-center">
                <LoadingAnimationCircle />
              </div>
            )}
            <h2>Confirm Highlight</h2>
            <p>Are you sure you want to highlight this picture?</p>
            <div className="flex justify-end gap-4 mt-4">
              <Button
                text="Cancel"
                icon={faXmark}
                onClick={() => setConfirmHighlightModal(false)} // Close the modal
                variant="red"
              />
              <Button
                text="Confirm"
                icon={faCheck}
                onClick={async () => {
                  setHighlightInProgress(true);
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
                  setHighlightInProgress(false);
                }}
                variant="green"
              />
            </div>
          </Modal>
          <ImageFullscreen
            fullscreen={fullscreen}
            setFullscreen={setFullscreen}
            image={data.image}
            alt={`${data.aircraft_registration || data.aircraft_code} ${locationTypeConverter(data.location_prefix)} ${data.location_airport_icao ?? data.location_string}, screenshot by ${data.user_username}`}
            aspectRatio={data.aspect_ratio}
            previewHash={previewHash}
          />
        </>
      )}
      <BlockElement
        id={`picture-${id.toString()}`}
        ref={ref}
        bgVariant={disableBlockElementStyles ? "none" : "default"}
        bordered={!disableBlockElementStyles}
      >
        {!loading && data ? (
          <>
            <ImageDisplay
              image={data.image}
              alt={`${data.aircraft_registration || data.aircraft_code} ${locationTypeConverter(data.location_prefix)} ${data.location_airport_icao ?? data.location_string}, screenshot by ${data.user_username}`}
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
                          <span className="text-sp-gray-500 dark:text-sp-gray-400 text-sm block whitespace-nowrap">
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
                            className={`${isLiked ? "text-sp-red-400!" : "hover:text-sp-red-400!"}`}
                            onClick={() => handleLikeClick.current?.()}
                          />
                          <span
                            className="leading-10 text-sp-gray-500 dark:text-sp-gray-400 px-1 text-sm select-none line-clamp-1 focus-visible:ring-3"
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
                          <span className="leading-10 text-sp-gray-500 dark:text-sp-gray-400 px-1 text-sm select-none">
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
                        <span className="leading-10 text-sp-gray-500 dark:text-sp-gray-400 select-none px-1 text-sm">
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
                          <span className="leading-10 text-sp-gray-500 dark:text-sp-gray-400 select-none px-1 text-sm ">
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
                      <span className="inline-block mb-2 text-sm py-0.5 px-2 bg-sp-gray-100 dark:bg-sp-gray-800 border border-sp-gray-200 dark:border-sp-gray-600 rounded-full mr-1.5">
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
                        {locationTypeConverter(data.location_prefix)}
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
                            <LabelDiv key={`${id}-${addon.id}`} text={addon.name} />
                          ),
                        )}
                      </div>
                    )}
                  </div>
                  <div className="grid lg:grid-cols-2 2xl:grid-cols-3 py-1 gap-2 md:gap-4">
                    {data.departure_airport_icao &&
                      data.arrival_airport_icao && (
                        <BlockElement bgVariant="alternative" className="p-4 flex flex-col justify-between overflow-hidden">
                          <div className="flex items-center gap-2">
                            <div className="max-w-[40%] overflow-hidden inline-block">
                              <span className="block text-2xl font-bold flex-1">
                                {data.departure_airport_icao}
                              </span>
                              <span className="block text-left text-sp-gray-500 dark:text-sp-gray-400 truncate">
                                {data.departure_airport_municipality ||
                                  data.departure_airport_name}
                              </span>
                            </div>
                            <FontAwesomeIcon
                              icon={faArrowRight}
                              className="text-sp-gray-500 dark:text-sp-gray-400 px-2"
                            />
                            <div className="max-w-[40%] inline-block">
                              <span className="block text-2xl font-bold flex-1">
                                {data.arrival_airport_icao}
                              </span>
                              <span className="block text-left text-sp-gray-500 dark:text-sp-gray-400 truncate">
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
                        </BlockElement>
                      )}
                    <BlockElement bgVariant="alternative" className="p-4 flex flex-col justify-evenly overflow-hidden">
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
                      <span className="block text-sp-gray-500 dark:text-sp-gray-400">
                        for {data.flightsim_name}
                      </span>
                    </BlockElement>
                    <BlockElement bgVariant="alternative" className="p-4 flex flex-col justify-evenly overflow-hidden">
                      {data.callsign && (
                        <>
                          {data.airline_callsign && (
                            <span className="text-sp-gray-500 dark:text-sp-gray-400 block">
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
                    </BlockElement>
                  </div>
                  <div className="py-1">
                    <span className="text-sp-gray-500 dark:text-sp-gray-400 text-sm">
                      All trademarks and product names mentioned are the
                      property of their respective owners and are not affiliated
                      with SimPictures.
                    </span>
                  </div>
                </div>
              </div>
              <ListComments
                pictureId={Number(data.id)}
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
      </BlockElement>
    </>
  );
}
