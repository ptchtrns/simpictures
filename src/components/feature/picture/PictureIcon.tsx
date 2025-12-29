"use client";

import ImageDisplay from "./ImageDisplay";
import { PictureListItem, PicturesContext } from "./ListPictures";
import { blurHashToDataURL } from "@/lib/utils/pixelsToBase64";
import { MouseEvent, useContext } from "react";
import Link from "next/link";
import locationTypeConverter from "@/lib/utils/locationTypeConverter";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMedal } from "@fortawesome/free-solid-svg-icons";

const PictureIcon = ({ data }: { data: PictureListItem }) => {
  const previewHash = data.preview_hash;
  const dataURL = blurHashToDataURL(previewHash) || "";
  const {
    setCurrentPicture,
    setCurrentPictureUuid,
    setIsOpen,
  } = useContext(PicturesContext);

  return (
    <Link
      href={`/picture/${data.id}`}
      onClick={(e: MouseEvent<HTMLAnchorElement>) => {
        if (e.button === 0) {
          e.preventDefault();
          e.stopPropagation();
          e.nativeEvent.stopImmediatePropagation();
          setIsOpen(true);
          setCurrentPicture(data.id);
          setCurrentPictureUuid(data.preview_uuid);
        }
      }}
      className={`block w-full bg-white dark:bg-sp-gray-700 rounded-xl overflow-visible outline-hidden border ${data.moderation_status === "rejected" ? "border-sp-red-400" : "border-sp-gray-200 hover:border-sp-gray-300 dark:border-sp-gray-600 dark:hover:border-sp-gray-500"} group focus-visible:ring-4`}
      data-id={data.id}
    >
      <div className="overflow-hidden rounded-[11px]">
        <ImageDisplay
          image={data.image}
          alt={`${data.aircraft_registration || data.aircraft_code} ${locationTypeConverter(data.location_prefix)} ${data.location_airport_icao ?? data.location_string}, screenshot by ${data.username}`}
          aspectRatio={data.aspect_ratio}
          previewHash={dataURL}
          quality={5}
          className="group-hover:scale-[101%] transition-all duration-400 ease-out"
        />
      </div>
      <div className="flex items-center gap-2 px-3 p-1">
        <span className="text-sm text-sp-gray-500 dark:text-sp-gray-400 grow">
          by {data.username}
        </span>
        {data.is_highlighted && (
          <FontAwesomeIcon icon={faMedal} className="text-sp-gold" />
        )}
      </div>
    </Link>
  );
};

export default PictureIcon;
