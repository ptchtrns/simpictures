"use client";

import ImageDisplay from "./ImageDisplay";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faLocationDot,
  faEarthAmericas,
  faDisplay,
  faPlane,
  faWalkieTalkie,
  faPuzzlePiece,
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
                    <div className="flex flex-row w-full my-0 justify-end"></div>
                  </div>
                </div>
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
                  <WarningBlock className="mt-2" variation="warning">
                    <p>
                      Please note that this content has not yet been reviewed by
                      the moderators.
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
