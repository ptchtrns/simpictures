"use client";

import ImageDisplay from "./ImageDisplay";
import { PictureListItem } from "./ListPictures";
import { blurHashToDataURL } from "@/lib/pixelsToBase64";
import Modal from "@/app/components/Modal";
import { MouseEvent, useEffect, useRef, useState } from "react";
import PictureView from "./Picture";
import UnpublishedPictureView from "./UnpublishedPicture";
import Link from "next/link";
import locationPrefixConverter from "@/lib/locationPrefixConverter";

const PictureIcon = ({ data }: { data: PictureListItem }) => {
  const previewHash = data.preview_hash;
  const dataURL = blurHashToDataURL(previewHash) || "";
  const [isOpen, setIsOpen] = useState(false);
  const openedProgrammatically = useRef(false); // Track if the modal was opened programmatically

  useEffect(() => {
    if (isOpen) {
      openedProgrammatically.current = true;
      if (window.location.pathname !== `/picture/${data.id}`) window.history.pushState({}, "", `/picture/${data.id}`);
    } else if (!isOpen && openedProgrammatically.current) {
      window.history.back();
      openedProgrammatically.current = false;
    }
  }, [isOpen, data.is_published, data.id]);

  // Handler for the history buttons (back/forward)
  useEffect(() => {
    const handlePopState = () => {
      if (isOpen) {
        setIsOpen(false);
        openedProgrammatically.current = false;
      }

      // If URL is /picture/:id, and id equals data.id, open the modal
      if (window.location.pathname === `/picture/${data.id}`) {
        setIsOpen(true);
        openedProgrammatically.current = true; // Mark as opened programmatically
      }
    };

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [isOpen, data.id]);

  return (
    <>
      <Modal isOpen={isOpen} setIsOpen={setIsOpen} isPicture={true} withCloseButton={true}>
        {data.is_published ? (
          <PictureView id={data.id} image={data.image} aspectRatio={data.aspect_ratio} previewHash={data.preview_hash} />
        ) : (
          <UnpublishedPictureView id={data.id} image={data.image} aspectRatio={data.aspect_ratio} previewHash={data.preview_hash} />
        )}
      </Modal>
      <Link
        href={`/picture/${data.id}`}
        onClick={(e: MouseEvent<HTMLAnchorElement>) => {
          if (e.button === 0) {
            e.preventDefault();
            setIsOpen(true);
          }
        }}
        className="block w-full with-rounded with-border block-element"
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
    </>
  );
};

export default PictureIcon;
