"use client";

import ImageDisplay from "./ImageDisplay";
import Image from "next/image";
import Link from "next/link";
import { useContext, useEffect, useRef, useState } from "react";
import clsx from "clsx";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
  faCheck,
  faShare,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";

import PictureSkeleton from "./PictureSkeleton";

import locationPrefixConverter from "@/lib/locationPrefixConverter";
import convertZuluToFullTime from "@/lib/convertMinutesToReadableTime";
import { pgFullUnpublishedPicture } from "@/app/types/data/pgPicture";
import { pfpWithPreview } from "@/lib/profileImages";
import { displayDate } from "@/lib/displayDate";
import WarningBlock from "@/app/components/WarningBlock";
import ReadMore from "@/app/components/ReadMore";
import axios from "axios";
import SanitizeContent from "@/app/components/SanitizeContent";
import { useInViewAnimation } from "@/lib/useInViewAnimation";
import ImageFullscreen from "./ImageFullscreen";
import Modal from "@/app/components/Modal";
import ShareLinkComponent from "@/app/components/ShareLinkComponent";
import { StyledButton } from "@/app/components/styledComponents/StyledButton";
import { RoundedButton } from "@/app/components/styledComponents/RoundedButton";
import cancelPicture from "@/app/actions/picture/manage/cancelPicture";
import { AuthContext } from "../AuthWrapper";

/**
 * Component of an unpublished picture
 *
 * @param param0
 * @returns
 */

export default function PicturePreviewView({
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
  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<pgFullUnpublishedPicture | null>(null);
  const { ref: inViewRef, isVisible: inViewVisible } =
    useInViewAnimation<HTMLDivElement>();
  const [fullscreen, setFullscreen] = useState(false);
  const urlInputRef = useRef<HTMLInputElement>(null);
  const [attributionModal, setAttributionModal] = useState<boolean>(false);
  const [cancelled, setCancelled] = useState<boolean>(false);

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
      {!loading && data && (
        <>
          <Modal isOpen={attributionModal} setIsOpen={setAttributionModal}>
            <h2>Share preview</h2>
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
                url={`https://simpictures.com/picture/preview/${data.preview_uuid}`}
                shareText="Check out this picture!"
              />
            </div>
            <StyledButton
              text="Ok"
              icon={faCheck}
              onClick={() => setAttributionModal(false)}
              buttonClassName="btn btn-blue"
              className="text-white mt-4 inline-block"
            />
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
        id={id.toString()}
        ref={inViewRef}
        className={clsx(
          "block-element with-border mb-4",
          initialAnimation !== "none" && "duration-500 ease-out",
          inViewVisible ? "opacity-100" : "opacity-0",
          initialAnimation === "slideInUp" &&
            (inViewVisible ? "translate-y-0" : "translate-y-4"),
        )}
      >
        {!loading && data ? (
          <>
            {cancelled ? (
              <div
                className={`w-full relative background-color-secondary aspect-[16/9] rounded-[11px]`}
              ></div>
            ) : (
              <ImageDisplay
                image={data.image}
                alt={`${locationPrefixConverter(data.location_prefix)} ${data.location_airport_icao ? data.location_airport_name + " (" + data.location_airport_icao + ")" : data.location_string}`}
                aspectRatio={data.aspect_ratio}
                previewHash={previewHash}
                onClick={() => setFullscreen(true)}
              />
            )}
            <div>
              <div className="px-6 py-4">
                <div className="relative">
                  {!cancelled && (
                    <div className="flex flex-col sm:flex-row">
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
                                quality={20}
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
                        <div className="flex flex-row w-full my-0 justify-end">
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
                        </div>
                        {(user?.username == data.user_username ||
                          user?.status == "moderator") && (
                          <div
                            className="flex items-center cursor-pointer group gap-1"
                            onClick={() =>
                              cancelPicture(id.toString()).then(() => {
                                setCancelled(true);
                              })
                            }
                          >
                            <RoundedButton icon={faXmark} />
                            <span className="leading-10 text-color-secondary select-none px-1 text-sm">
                              Cancel
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                {cancelled ? (
                  <div className="mt-4 text-color-secondary">
                    <p>Your submission has been cancelled</p>
                  </div>
                ) : (
                  <div>
                    <div className="my-3" style={{ whiteSpace: "pre-wrap" }}>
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
                    <WarningBlock className="mt-2" variation="warning">
                      <p>
                        Please note that this content has not yet been reviewed
                        by screeners.
                      </p>
                    </WarningBlock>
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
