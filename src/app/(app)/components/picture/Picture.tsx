"use client";

import ImageDisplay from "./ImageDisplay";
import Image from "next/image";
import Link from "next/link";
import { useContext, useEffect, useRef, useState } from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faLocationDot,
  faEarthAmericas,
  faDisplay,
  faPlane,
  faWalkieTalkie,
  faPuzzlePiece,
  faEllipsis,
  faHeart,
  faCopyright,
  faCopy,
  faCheck,
  faShare,
  faDownload,
  faLink,
  faEnvelope,
} from "@fortawesome/free-solid-svg-icons";
import { faHeart as regularFaHeart } from "@fortawesome/free-regular-svg-icons";

import ListComments from "./comments/ListComments";
import {
  RoundedButton,
  RoundedButtonLink,
} from "@/app/components/styledComponents/RoundedButton";
import {
  StyledDropwdownMenu,
  StyledDropdownMenuButtonOption,
} from "@/app/components/styledComponents/Dropdown";
import PictureSkeleton from "./PictureSkeleton";
import controlPictureLikes from "@/app/actions/picture/likes/controlPictureLikes";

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
import axios from "axios";
import downloadFile from "@/lib/downloadFile";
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
import SanitizeContent from "@/app/components/SanitizeContent";
import { AuthContext } from "../AuthWrapper";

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
}: {
  id: number;
  image: string;
  aspectRatio: string;
  previewHash: string;
}) {
  const { user } = useContext(AuthContext);

  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<pgFullPicture | null>();
  const [likesNumber, setLikesNumber] = useState<number>(0);
  const [isLiked, setIsLiked] = useState<boolean>(false);
  const [dropDownMenu, setDropDownMenu] = useState<boolean>(false);
  const [attributionModal, setAttributionModal] = useState<boolean>(false);

  const menuButtonRef = useRef(null);
  const menuRef = useRef(null);
  useClickOutside(() => setDropDownMenu(false), [menuButtonRef, menuRef]);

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
    const fetch = async () => {
      const dataFetch: pgFullPicture = (
        await axios.get("/api/v1/picture", {
          params: {
            id,
          },
        })
      ).data;
      setLikesNumber(dataFetch.like_count ? dataFetch.like_count : 0);
      setData(dataFetch);
      setIsLiked(dataFetch.is_liked);
      setLoading(false);
    };
    try {
      fetch();
    } catch (e) {
      console.log("Screenshot data fetching problem: " + e);
    }
  }, [id]);

  useEffect(() => {
    if (urlInputRef.current) {
      urlInputRef.current.focus();
    }
  }, [attributionModal]);

  return (
    <>
      <div className="block-element with-border mb-4" id={id.toString()}>
        {!loading && data ? (
          <>
            <Modal isOpen={attributionModal} setIsOpen={setAttributionModal}>
              <h2>Share</h2>
              <div className="w-full lg:w-[80%] mx-auto mb-4 mt-6">
                <ImageDisplay
                  image={data.image}
                  alt={`${locationPrefixConverter(data.location_prefix)} ${data.location_airport_icao ? data.location_airport_name + " (" + data.location_airport_icao + ")" : data.location_string}`}
                  aspectRatio={data.aspect_ratio}
                  previewHash={previewHash}
                />
              </div>
              <div className="mt-4">
                <StyledInput
                  ref={urlInputRef}
                  label="Address"
                  className="block"
                  type="text"
                  placeholder="URL"
                  id={`URL-${id.toString()}`}
                  name="URL"
                  value={`https://app.simpictures.com/picture/${data.id}`}
                  icon={faLink}
                  onFocus={(e) => {
                    e.target.select();
                    navigator.clipboard.writeText(
                      `https://app.simpictures.com/picture/${data.id.toString()}`,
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
                    href={`https://www.facebook.com/sharer/sharer.php?u=${`https://app.simpictures.com/picture/${data.id}`}`}
                    isExternal
                    icon={faFacebook}
                  />
                  <RoundedButtonLink
                    href={`https://bsky.app/intent/compose?text=Check%20this%20out!%20${`https://app.simpictures.com/picture/${data.id}`}`}
                    isExternal
                    icon={faBluesky}
                  />
                  <RoundedButtonLink
                    href={`https://twitter.com/intent/tweet?url=${`https://app.simpictures.com/picture/${data.id}`}&text=Check%20this%20out!`}
                    isExternal
                    icon={faTwitter}
                  />
                  <RoundedButtonLink
                    href={`https://threads.net/intent/post?text=Check%20this%20out!%20${`https://app.simpictures.com/picture/${data.id}`}`}
                    isExternal
                    icon={faThreads}
                  />
                  <RoundedButtonLink
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${`https://app.simpictures.com/picture/${data.id}`}`}
                    isExternal
                    icon={faLinkedin}
                  />
                  <RoundedButtonLink
                    href={`https://api.whatsapp.com/send?text=Check%20this%20out:%20${`https://app.simpictures.com/picture/${data.id}`}`}
                    isExternal
                    icon={faWhatsapp}
                  />
                  <RoundedButtonLink
                    href={`https://www.reddit.com/submit?url=${`https://app.simpictures.com/picture/${data.id}`}&title=Check%20this%20out!`}
                    isExternal
                    icon={faReddit}
                  />
                  <RoundedButtonLink
                    href={`https://t.me/share/url?url=${`https://app.simpictures.com/picture/${data.id}`}&text=Check%20this%20out!`}
                    isExternal
                    icon={faTelegram}
                  />
                  <RoundedButtonLink
                    href={`https://pinterest.com/pin/create/button/?url=${`https://app.simpictures.com/picture/${data.id}`}&media=${`https://app.simpictures.com/picture/${data.id}`}/image.jpg&description=Check%20this%20out!`}
                    isExternal
                    icon={faPinterest}
                  />
                  <RoundedButtonLink
                    href={`mailto:?subject=Check%20this%20out!&body=${`https://app.simpictures.com/picture/${data.id}`}`}
                    isExternal
                    icon={faEnvelope}
                  />
                  <RoundedButton
                    icon={faLink}
                    onClick={() => {
                      navigator.clipboard.writeText(
                        `https://app.simpictures.com/picture/${data.id.toString()}`,
                      );
                      setDisplayLinkCopiedMessage(true);
                    }}
                  />
                </div>
              </div>
              <h3 className="mb-2 mt-5">License information</h3>
              {data.usage_outside && (
                <>
                  <p className="my-1">
                    The image may be copied and distributed for any purpose,
                    including commercial use, provided attribution is given.
                    Learn more about this license here:{" "}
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
                    If you remix, transform, or build upon the image, you may
                    not distribute the modified material. Attribution is
                    required, but the use of the image does not imply
                    endorsement by the author.
                  </p>
                  <p className="my-1">
                    Here is an example of how you can attribute the author under
                    this license:
                  </p>
                  <p className="my-1 text-sm">
                    <i>
                      Picture by {data.user_username} on
                      https://app.simpictures.com/member/{data.user_username},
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
                    Please read license information before downloading this
                    image.
                  </p>
                </>
              )}
              {user && user.status === "moderator" && (
                <>
                  <h3 className="mb-2 mt-5">Info for moderators</h3>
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
            <ImageDisplay
              image={data.image}
              alt={`${locationPrefixConverter(data.location_prefix)} ${data.location_airport_icao ? data.location_airport_name + " (" + data.location_airport_icao + ")" : data.location_string}`}
              aspectRatio={data.aspect_ratio}
              previewHash={previewHash}
            />
            <div className="pb-2">
              <div className="px-6 pt-4">
                <div className="relative">
                  <div className="flex flex-col sm:flex-row">
                    <div className="w-full">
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
                    <div className="flex flex-row w-full mt-4 sm:my-0 justify-between sm:justify-end">
                      <div className="w-10 sm:ml-4 text-center text-sm flex flex-col gap-1">
                        {user ? (
                          <RoundedButton
                            icon={!isLiked ? regularFaHeart : faHeart}
                            onClick={debounce(
                              async () => {
                                const result = await controlPictureLikes(
                                  data.id,
                                );
                                if (result.result === "added") {
                                  setIsLiked(true);
                                  setLikesNumber(
                                    (likesNumber) => Number(likesNumber) + 1,
                                  );
                                } else if (result.result === "removed") {
                                  setIsLiked(false);
                                  setLikesNumber(
                                    (likesNumber) => Number(likesNumber) - 1,
                                  );
                                }
                              },
                              1000,
                              true,
                            )}
                            className={`${isLiked ? "!text-red" : "hover:!text-red"} grow`}
                          />
                        ) : (
                          <RoundedButtonLink
                            icon={regularFaHeart}
                            href="/auth/"
                            className="grow"
                          />
                        )}

                        <span className="text-xs text-color-secondary align-middle">
                          {likesNumber}
                        </span>
                      </div>
                      <div className="w-10 ml-2 text-center text-sm flex flex-col gap-1">
                        <RoundedButton
                          icon={faShare}
                          onClick={() => {
                            setAttributionModal(true);
                          }}
                          className="grow"
                        />
                        <span className="text-xs text-color-secondary align-middle">
                          Share
                        </span>
                      </div>
                      <div className="w-10 ml-2 text-center flex flex-col gap-1 relative">
                        <RoundedButton
                          icon={faEllipsis}
                          onClick={() =>
                            setDropDownMenu((dropDownMenu) => !dropDownMenu)
                          }
                          className="grow"
                          ref={menuButtonRef}
                        />
                        <span className="text-xs text-color-secondary align-middle">
                          More
                        </span>
                        <StyledDropwdownMenu
                          showMenu={dropDownMenu}
                          setShowMenu={setDropDownMenu}
                          ref={menuRef}
                        >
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
                  <div className="mt-3" style={{ whiteSpace: "pre-wrap" }}>
                    <ReadMore maxLines={2}>
                      <SanitizeContent
                        data={data.description as string}
                        className="text-md"
                      />
                    </ReadMore>
                  </div>
                  <div className="flex flex-col lg:flex-row py-1">
                    <div className="flex flex-col flex-1 pr-8">
                      <div className="flex flex-row py-1">
                        <div className="flex flex-col w-4 mr-4">
                          <FontAwesomeIcon
                            icon={faEarthAmericas}
                            className="text-color-secondary mt-1"
                          />
                        </div>
                        <div className="flex flex-col">
                          {locationPrefixConverter(data.location_prefix)}{" "}
                          {data.location_airport_icao
                            ? data.location_airport_name +
                              " (" +
                              data.location_airport_icao +
                              ")"
                            : data.location_string}
                        </div>
                      </div>
                      {data.departure_airport_icao &&
                        data.departure_airport_name && (
                          <div className="flex flex-row py-1">
                            <div className="flex flex-col w-4 mr-4 items-center">
                              <FontAwesomeIcon
                                icon={faLocationDot}
                                className="text-color-secondary mt-1"
                              />
                              <Image
                                alt="Route line"
                                src={"/line.svg"}
                                height={50}
                                width={2}
                                className="my-2 select-none"
                              />
                              <FontAwesomeIcon
                                icon={faLocationDot}
                                className="text-color-secondary mb-1"
                              />
                            </div>
                            <div className="flex flex-col">
                              <div>
                                {data.departure_airport_icao} -{" "}
                                {data.departure_airport_name}
                              </div>
                              <div className="flex grow items-center">
                                <div className="flex flex-col">
                                  <span className="block text-sm text-color-secondary">
                                    {data.flight_number}
                                  </span>
                                  <span className="block text-sm text-color-secondary">
                                    {data.flight_time &&
                                      convertZuluToFullTime(
                                        data.flight_time.toString(),
                                      ) + " / "}
                                    {data.flight_distance}nm
                                  </span>
                                </div>
                              </div>
                              <div>
                                {data.arrival_airport_icao} -{" "}
                                {data.arrival_airport_name}
                              </div>
                            </div>
                          </div>
                        )}
                      <div className="flex flex-row py-1">
                        <div className="flex flex-col w-4 mr-4 items-center">
                          <FontAwesomeIcon
                            icon={faDisplay}
                            className="text-color-secondary mt-1"
                          />
                        </div>
                        <div className="flex flex-col">
                          {data.flightsim_name}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col flex-1">
                      <div className="flex flex-row py-1">
                        <div className="flex flex-col w-4 mr-4">
                          <FontAwesomeIcon
                            icon={faPlane}
                            className="text-color-secondary mt-1"
                          />
                        </div>
                        <div className="flex flex-col">
                          <span className="block">{data.aircraft_name}</span>
                          {data.airline_name && (
                            <span className="block">
                              {data.airline_name}
                              {data.aircraft_registration &&
                                `, ${data.aircraft_registration}`}
                            </span>
                          )}
                        </div>
                      </div>
                      {data.callsign && (
                        <div className="flex flex-row py-1">
                          <div className="flex flex-col w-4 mr-4 items-center">
                            <FontAwesomeIcon
                              icon={faWalkieTalkie}
                              className="text-color-secondary mt-1"
                            />
                          </div>
                          <div className="flex flex-col">{data.callsign}</div>
                        </div>
                      )}
                    </div>
                  </div>
                  {data.addons && data.addons.length > 0 && (
                    <div className="flex flex-row py-1">
                      <div className="flex flex-col w-4 mr-4 items-center">
                        <FontAwesomeIcon
                          icon={faPuzzlePiece}
                          className="text-color-secondary mt-1"
                        />
                      </div>
                      <div>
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
                    </div>
                  )}
                  <div className="flex flex-row py-1">
                    <div className="flex flex-col w-4 mr-4 items-center">
                      <FontAwesomeIcon
                        icon={faCopyright}
                        className="text-color-secondary mt-1"
                      />
                    </div>
                    <div className="flex flex-col">
                      <span
                        onClick={() => {
                          setAttributionModal(true);
                        }}
                        className="cursor-pointer"
                      >
                        Picture License:
                        {data.usage_outside
                          ? " Creative Commons BY-ND 4.0"
                          : " All Rights Reserved"}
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
