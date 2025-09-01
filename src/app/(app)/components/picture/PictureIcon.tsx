"use client";

import ImageDisplay from "./ImageDisplay";
import { PictureListItem, PicturesContext } from "./ListPictures";
import { blurHashToDataURL } from "@/lib/pixelsToBase64";
import { MouseEvent, useContext } from "react";
import Link from "next/link";
import locationPrefixConverter from "@/lib/locationPrefixConverter";
import { useInViewAnimation } from "@/lib/useInViewAnimation";

const PictureIcon = ({ data }: { data: PictureListItem }) => {
  const previewHash = data.preview_hash;
  const dataURL = blurHashToDataURL(previewHash) || "";
  const { setCurrentPicture, setCurrentPictureUuid, modalsInSwitch, setIsOpen } =
    useContext(PicturesContext);

  const { ref: inViewRef, isVisible: inViewVisible } =
    useInViewAnimation<HTMLAnchorElement>();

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
      ref={inViewRef}
      className={`block w-full with-rounded outline-none border ${data.moderation_status === "rejected" ? "border-sp-red-400" : "border-sp-gray-200 dark:border-sp-gray-600"} ${data.is_highlighted && "shadow-[0_0_12px_rgba(250,204,21,1)]"} block-element ${modalsInSwitch && `transition-all duration-500 ease-out ${inViewVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`} focus-visible:ring-4`}
      data-id={data.id}
    >
      <ImageDisplay
        image={data.image}
        alt={`${data.aircraft_registration || data.aircraft_code} ${locationPrefixConverter(data.location_prefix)} ${data.location_airport_icao ?? data.location_string}, screenshot by ${data.username}`}
        aspectRatio={data.aspect_ratio}
        previewHash={dataURL}
        quality={5}
      />
      <div className="flex gap-2 px-3 p-1">
        <span className="text-sm text-color-secondary">by {data.username}</span>
      </div>
    </Link>
  );
};

export default PictureIcon;
