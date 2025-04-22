"use client";

import ImageDisplay from "./ImageDisplay";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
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
import { StyledLink } from "@/app/components/styledComponents/StyledLink";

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
}: {
  id: number;
  image: string;
  aspectRatio: string;
  previewHash: string;
}) {
  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<pgFullUnpublishedPicture | null>(null);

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
      <div className="block-element with-border mb-4" id={id.toString()}>
        {!loading && data ? (
          <>
            <ImageDisplay
              image={data.image}
              alt={`${locationPrefixConverter(data.location_prefix)} ${data.location_airport_icao ? data.location_airport_name + " (" + data.location_airport_icao + ")" : data.location_string}`}
              aspectRatio={data.aspect_ratio}
              previewHash={previewHash}
            />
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
                    <div className="flex flex-row w-full my-0 justify-end"></div>
                  </div>
                </div>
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
                              <StyledLink href="/">
                                {data.location_airport_icao}
                              </StyledLink>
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
                          <div className="with-rounded p-4 bg-bw6 dark:bg-bw0half with-border flex flex-col justify-between overflow-hidden">
                            <div className="flex items-center gap-2">
                              <div className="max-w-[40%] overflow-hidden inline-block">
                                <Link
                                  href=""
                                  className="block text-2xl font-bold flex-1"
                                >
                                  {data.departure_airport_icao}
                                </Link>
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
                                <Link
                                  href=""
                                  className="block text-2xl font-bold flex-1"
                                >
                                  {data.arrival_airport_icao}
                                </Link>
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
                      <div className="with-rounded p-4 bg-bw6 dark:bg-bw0half with-border flex flex-col justify-between overflow-hidden">
                        {data.aircraft_registration && (
                          <>
                            <Link href="" className="text-xl font-bold block">
                              {data.aircraft_registration}
                            </Link>{" "}
                          </>
                        )}
                        <span className="text-xl font-bold block">
                          {data.aircraft_name}
                        </span>
                        <span className="block text-color-secondary">
                          for {data.flightsim_name}
                        </span>
                      </div>
                      <div className="with-rounded p-4 bg-bw6 dark:bg-bw0half with-border flex flex-col justify-between overflow-hidden">
                        {data.callsign && (
                          <>
                            <span className="text-color-secondary block">
                              {data.airline_callsign}
                            </span>
                            <span className="text-xl font-bold">
                              {data.callsign}{" "}
                              {data.flight_number && `(${data.flight_number})`}
                            </span>
                          </>
                        )}
                        <div>
                          <span>
                            {(data.airline_name &&
                              `Operated by ${data.airline_name}`) ??
                              "Private operator"}
                          </span>
                        </div>
                      </div>
                    </div>
                    <WarningBlock className="mt-2" variation="warning">
                    <p>
                      Please note that this content has not yet been reviewed by
                      screeners.
                    </p>
                  </WarningBlock>
                  </div>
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
