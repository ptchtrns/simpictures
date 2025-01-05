"use client";

import ImageDisplay from "./ImageDisplay";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faLocationDot,
  faEarthAmericas,
  faDisplay,
  faPlane,
  faWalkieTalkie,
  faPuzzlePiece,
  faCopyright,
  faXmark,
  faCheck,
  faShare,
  faLink,
  faEnvelope,
} from "@fortawesome/free-solid-svg-icons";

import {
  RoundedButton,
  RoundedButtonLink,
} from "@/app/components/styledComponents/RoundedButton";
import PictureSkeleton from "./PictureSkeleton";

import locationPrefixConverter from "@/lib/locationPrefixConverter";
import convertZuluToFullTime from "@/lib/convertMinutesToReadableTime";
import cancelPicture from "@/app/actions/picture/manage/cancelPicture";
import { pgFullUnpublishedPicture } from "@/app/types/data/pgPicture";
import { pfpWithPreview } from "@/lib/profileImages";
import { displayDate } from "@/lib/displayDate";
import Modal from "@/app/components/Modal";
import { StyledButton } from "@/app/components/styledComponents/StyledButton";
import WarningBlock from "@/app/components/WarningBlock";
import ReadMore from "@/app/components/ReadMore";
import axios from "axios";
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
import StyledInput from "@/app/components/styledComponents/StyledInput";
import SanitizeContent from "@/app/components/SanitizeContent";

/**
 * Component of an unpublished picture
 *
 * @param param0
 * @returns
 */

export default function UnpublishedPictureView({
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
  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<pgFullUnpublishedPicture | null>(null);
  const [attributionModal, setAttributionModal] = useState<boolean>(false);

  const [cancelled, setCancelled] = useState<boolean>(false);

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
      const dataFetch: pgFullUnpublishedPicture = (
        await axios.get("/api/v1/unpublished-picture", {
          params: {
            id,
          },
        })
      ).data;

      setData(dataFetch);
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
              <h2>Share preview</h2>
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
                  value={`https://app.simpictures.com/picture/preview/${data.preview_uuid}`}
                  icon={faLink}
                  onFocus={(e) => {
                    e.target.select();
                    navigator.clipboard.writeText(
                      `https://app.simpictures.com/picture/preview/${data.preview_uuid}`,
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
                    href={`https://www.facebook.com/sharer/sharer.php?u=${`https://app.simpictures.com/picture/preview/${data.preview_uuid}`}`}
                    isExternal
                    icon={faFacebook}
                  />
                  <RoundedButtonLink
                    href={`https://bsky.app/intent/compose?text=Check%20this%20out!%20${`https://app.simpictures.com/picture/preview/${data.preview_uuid}`}`}
                    isExternal
                    icon={faBluesky}
                  />
                  <RoundedButtonLink
                    href={`https://twitter.com/intent/tweet?url=${`https://app.simpictures.com/picture/preview/${data.preview_uuid}`}&text=Check%20this%20out!`}
                    isExternal
                    icon={faTwitter}
                  />
                  <RoundedButtonLink
                    href={`https://www.threads.net/share?url=${`https://app.simpictures.com/picture/preview/${data.preview_uuid}`}`}
                    isExternal
                    icon={faThreads}
                  />
                  <RoundedButtonLink
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${`https://app.simpictures.com/picture/preview/${data.preview_uuid}`}`}
                    isExternal
                    icon={faLinkedin}
                  />
                  <RoundedButtonLink
                    href={`https://api.whatsapp.com/send?text=Check%20this%20out:%20${`https://app.simpictures.com/picture/preview/${data.preview_uuid}`}`}
                    isExternal
                    icon={faWhatsapp}
                  />
                  <RoundedButtonLink
                    href={`https://www.reddit.com/submit?url=${`https://app.simpictures.com/picture/preview/${data.preview_uuid}`}&title=Check%20this%20out!`}
                    isExternal
                    icon={faReddit}
                  />
                  <RoundedButtonLink
                    href={`https://t.me/share/url?url=${`https://app.simpictures.com/picture/preview/${data.preview_uuid}`}&text=Check%20this%20out!`}
                    isExternal
                    icon={faTelegram}
                  />
                  <RoundedButtonLink
                    href={`https://pinterest.com/pin/create/button/?url=${`https://app.simpictures.com/picture/preview/${data.preview_uuid}`}&media=${`https://app.simpictures.com/picture/preview/${data.preview_uuid}`}/image.jpg&description=Check%20this%20out!`}
                    isExternal
                    icon={faPinterest}
                  />
                  <RoundedButtonLink
                    href={`mailto:?subject=Check%20this%20out!&body=${`https://app.simpictures.com/picture/preview/${data.preview_uuid}`}`}
                    isExternal
                    icon={faEnvelope}
                  />
                  <RoundedButton
                    icon={faLink}
                    onClick={() => {
                      navigator.clipboard.writeText(
                        `https://app.simpictures.com/picture/preview/${data.preview_uuid}`,
                      );
                      setDisplayLinkCopiedMessage(true);
                    }}
                  />
                </div>
              </div>
              <StyledButton
                text="Ok"
                icon={faCheck}
                onClick={() => setAttributionModal(false)}
                buttonClassName="btn btn-blue"
                className="text-white mt-4 inline-block"
              />
            </Modal>
            {cancelled ? (
              <div
                className={`w-full relative background-color-secondary aspect-[16/9] rounded-[14px]`}
              ></div>
            ) : (
              <ImageDisplay
                image={data.image}
                alt={`${locationPrefixConverter(data.location_prefix)} ${data.location_airport_icao ? data.location_airport_name + " (" + data.location_airport_icao + ")" : data.location_string}`}
                aspectRatio={data.aspect_ratio}
                previewHash={previewHash}
              />
            )}
            <div>
              <div className="px-6 py-4">
                <div className="relative">
                  <div className="flex flex-row">
                    <div className="w-full">
                      <Link
                        href={`/member/${data.user_username}`}
                        className="inline-flex flex-row group items-center"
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
                    <div className="flex flex-row w-full my-0 justify-end">
                      {!cancelled && (
                        <>
                          {data.moderation_status !== "rejected" && (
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
                          )}
                          <div className="w-10 ml-2 text-center text-sm flex flex-col gap-1">
                            <RoundedButton
                              icon={faXmark}
                              onClick={() =>
                                cancelPicture(id.toString()).then(() => {
                                  setCancelled(true);
                                })
                              }
                              className="grow"
                            />
                            <span className="text-xs text-color-secondary align-middle">
                              Cancel
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                {cancelled ? (
                  <div className="mt-4 text-color-secondary">
                    <p>Your submission has been cancelled</p>
                  </div>
                ) : (
                  <div>
                    <div className="mt-6" style={{ whiteSpace: "pre-wrap" }}>
                      <ReadMore maxLines={2}>
                        <SanitizeContent
                          data={data.description as string}
                          className="text-md block"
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
                          {data.usage_outside
                            ? "Creative Commons BY-ND 4.0"
                            : "All Rights Reserved"}
                        </span>
                      </div>
                    </div>
                    {data.moderation_status ? (
                      <>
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
                        <WarningBlock className="mt-2" variation="error">
                          <p>Unfortunately, your picture has been rejected.</p>
                          {data.moderation_message && (
                            <>
                              <p>Reason:</p>
                              <p>{data.moderation_message}</p>
                            </>
                          )}
                          {data.allow_appeals && (
                            <p>
                              You can appeal by sending an email to{" "}
                              <Link
                                href="mailto:appeal@simpictures.com"
                                className="font-bold"
                              >
                                appeal@simpictures.com
                              </Link>{" "}
                              or by creating a ticket on our{" "}
                              <Link
                                href="https://discord.com/invite/8xqrfNYhfU"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-bold"
                              >
                                Discord server
                              </Link>
                            </p>
                          )}
                        </WarningBlock>
                      </>
                    ) : (
                      <WarningBlock className="mt-2" variation="warning">
                        <p>
                          Your submission is going to be approved by the
                          moderators very soon
                        </p>
                      </WarningBlock>
                    )}
                  </div>
                )}
              </div>
            </div>
          </>
        ) : (
          <PictureSkeleton
            image={image}
            aspectRatio={aspectRatio}
            previewHash={previewHash}
          />
        )}
      </div>
    </>
  );
}
