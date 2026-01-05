"use client";

import ImageDisplay from "../pictureRefactored/PictureDisplay";
import Image from "next/image";
import Link from "next/link";
import { useContext, useEffect, useState } from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
  faCheck,
  faCopy,
  faShare,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";

import PictureSkeleton from "./PictureSkeleton";

import locationTypeConverter from "@/lib/utils/locationTypeConverter";
import convertZuluToFullTime from "@/lib/utils/convertMinutesToReadableTime";
import { pgFullUnpublishedPicture } from "@/app/types/data/pgPicture";
import { pfpWithPreview } from "@/lib/utils/profileImages";
import { displayDate } from "@/lib/utils/displayDate";
import WarningBlock from "@/components/common/WarningBlock";
import ReadMore from "@/components/common/ReadMore";
import axios from "axios";
import SanitizeContent from "@/components/common/SanitizeContent";
import ImageFullscreen from "./ImageFullscreen";
import Modal from "@/components/common/Modal";
import ShareLinkComponent from "@/components/common/ShareLinkComponent";
import { Button } from "@/components/common/Button";
import { RoundedButton } from "@/components/common/RoundedButton";
import cancelPicture from "@/app/actions/picture/manage/cancelPicture";
import { AuthContext } from "../auth/AuthWrapper";
import BlockElement from "@/components/common/BlockElement";
import { LabelDiv } from "@/components/common/Label";
import SkeletonElement from "@/components/common/SkeletonElement";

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
  disableBlockElementStyles = false,
}: {
  id: number;
  image: string;
  aspectRatio: string;
  previewHash: string;
  disableBlockElementStyles?: boolean;
}) {
  const { user } = useContext(AuthContext);
  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<pgFullUnpublishedPicture | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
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

  return (
    <>
      {!loading && data && (
        <>
          <Modal isOpen={attributionModal} setIsOpen={setAttributionModal}>
            <h2>Share preview</h2>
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
                url={`https://simpictures.com/picture/preview/${data.preview_uuid}`}
                shareText="Check out this picture!"
              />
            </div>
            <Button
              text="Ok"
              icon={faCheck}
              onClick={() => setAttributionModal(false)}
              variant="blue"
              className="mt-4"
            />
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
        id={id.toString()}
        bgVariant={disableBlockElementStyles ? "none" : "default"}
        bordered={!disableBlockElementStyles}
      >
        {!loading && data ? (
          <>
            {cancelled ? (
              <SkeletonElement className="w-full aspect-video rounded-[11px]" />
            ) : (
              <ImageDisplay
                image={data.image}
                alt={`${data.aircraft_registration || data.aircraft_code} ${locationTypeConverter(data.location_prefix)} ${data.location_airport_icao ?? data.location_string}, screenshot by ${data.user_username}`}
                aspectRatio={data.aspect_ratio}
                previewHash={previewHash}
                onClick={() => setFullscreen(true)}
              />
            )}
            <div>
              <div className="px-6 py-4">
                <div className="relative">
                  {!cancelled && (
                    <div className="flex has-[>_:nth-child(2)>_:nth-child(2)]:flex-col sm:has-[>_:nth-child(2)>_:nth-child(2)]:flex-row flex-row sm:flex-row">
                      {/* flex-row only when there is more than 1 child in the second child and on sm screens */}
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
                            <span className="text-sp-gray-500 dark:text-sp-gray-400 text-sm block whitespace-nowrap">
                              {displayDate(new Date(data.created_at))}
                            </span>
                          </div>
                        </Link>
                      </div>
                      <div className="flex flex-row w-full has-[>_:nth-child(2)]:mt-4 sm:has-[>_:nth-child(2)]:mt-0 sm:my-0 justify-end has-[>_:nth-child(2)]:justify-between sm:has-[>_:nth-child(2)]:justify-end sm:justify-end gap-4">
                        {!cancelled && (
                          <>
                            {data.moderation_status !== "rejected" && (
                              <div
                                className="flex items-center cursor-pointer group gap-1 shrink-0"
                                onClick={() => {
                                  setAttributionModal(true);
                                }}
                              >
                                <RoundedButton icon={faShare} />
                                <span className="leading-10 text-sp-gray-500 dark:text-sp-gray-400 select-none px-1 text-sm">
                                  Share
                                </span>
                              </div>
                            )}
                            {(user?.username == data.user_username ||
                              user?.status == "moderator") && (
                              <>
                              <div
                                className="flex items-center cursor-pointer group gap-1 shrink-0"
                                onClick={() => {
                                  navigator.clipboard.writeText(data.id.toString());
                                }}
                                >
                                <RoundedButton icon={faCopy} />
                                <span className="leading-10 text-sp-gray-500 dark:text-sp-gray-400 select-none px-1 text-sm">
                                  Copy ID
                                </span>{/* Add watermark button planned */}
                              </div>
                              <div
                                className="flex items-center cursor-pointer group gap-1 shrink-0"
                                onClick={() =>
                                  cancelPicture(id.toString()).then(() => {
                                    setCancelled(true);
                                  })
                                }
                                >
                                <RoundedButton icon={faXmark} />
                                <span className="leading-10 text-sp-gray-500 dark:text-sp-gray-400 select-none px-1 text-sm">
                                  Cancel
                                </span>
                              </div>
                              </>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                {cancelled ? (
                  <div className="mt-4 text-sp-gray-500 dark:text-sp-gray-400">
                    <p>Submission cancelled.</p>
                  </div>
                ) : (
                  <div>
                    <div className="my-3" style={{ whiteSpace: "pre-wrap" }}>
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
                              <LabelDiv key={`${id}-${addon.id ?? addon.name}`} text={addon.name} />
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
                    {(user?.username == data.user_username ||
                    user?.status == "moderator") ?
                    (data.moderation_status ? (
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
                              <p className="whitespace-pre-line">
                                {data.moderation_message}
                              </p>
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
                                href="https://discord.gg/s2AkCsBPj3"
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
                          Your submission will be reviewed by screeners
                          soon
                        </p>
                      </WarningBlock>
                    )) : (
                      <WarningBlock className="mt-2" variation="warning">
                        <p>
                          Please note that this content has not yet been reviewed
                          by screeners.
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
      </BlockElement>
    </>
  );
}
