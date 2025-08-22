"use client";

import ImageDisplay from "./ImageDisplay";
import { PictureListItem, PicturesContext } from "./ListPictures";
import { blurHashToDataURL } from "@/lib/pixelsToBase64";
import Modal from "@/app/components/Modal";
import { MouseEvent, useContext, useEffect, useRef, useState } from "react";
import PictureView from "./Picture";
import UnpublishedPictureView from "./UnpublishedPicture";
import Link from "next/link";
import locationPrefixConverter from "@/lib/locationPrefixConverter";
import { RoundedButton } from "@/app/components/styledComponents/RoundedButton";
import { faArrowLeft, faArrowRight } from "@fortawesome/free-solid-svg-icons";
import { useSwipeable } from "react-swipeable";

const PictureIcon = ({ data }: { data: PictureListItem }) => {
  const previewHash = data.preview_hash;
  const dataURL = blurHashToDataURL(previewHash) || "";
  const [isOpen, setIsOpen] = useState(false);
  const openedProgrammatically = useRef(false); // Track if the modal was opened programmatically
  const { pictures, currentPicture, setCurrentPicture, switchPicture, initialPage } = useContext(PicturesContext);

  const swipeHandlers = useSwipeable({
    onSwipedLeft: () => switchPicture("next"),
    onSwipedRight: () => switchPicture("previous")
  });

  useEffect(() => {
    if (isOpen && data.id === currentPicture) {
      openedProgrammatically.current = true;
      if (window.location.pathname !== `/picture/${data.id}`) {window.history.pushState({}, "", `/picture/${data.id}`); console.log("hi");}
    } else if (!isOpen && openedProgrammatically.current) {
      window.history.pushState({}, "", initialPage);
      openedProgrammatically.current = false;
    }
  }, [isOpen, data.is_published, data.id, initialPage, currentPicture]);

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

  useEffect(() => {
    if (currentPicture === data.id) {
      setIsOpen(true);
      openedProgrammatically.current = true; // Mark as opened programmatically
    } else {
      setIsOpen(false);
      openedProgrammatically.current = false; // Reset when the picture changes
    }
  }, [currentPicture, data.id]);

  return (
    <>
      <div {...swipeHandlers}>
        <Modal isOpen={isOpen} setIsOpen={setIsOpen} isPicture={true} withCloseButton={true}>
          {pictures[pictures.findIndex(obj => obj.id === currentPicture) - 1] && <div className="hidden md:block fixed left-4 top-1/2 -translate-y-1/2"><RoundedButton icon={faArrowLeft} onClick={() => switchPicture("previous")} /></div>}
          {pictures[pictures.findIndex(obj => obj.id === currentPicture) + 1] && <div className="hidden md:block fixed right-4 top-1/2 -translate-y-1/2"><RoundedButton icon={faArrowRight} onClick={() => switchPicture("next")} /></div>}
          {data.is_published ? (
            <PictureView id={data.id} image={data.image} aspectRatio={data.aspect_ratio} previewHash={data.preview_hash} />
          ) : (
            <UnpublishedPictureView id={data.id} image={data.image} aspectRatio={data.aspect_ratio} previewHash={data.preview_hash} />
          )}
        </Modal>
      </div>
      <Link
        href={`/picture/${data.id}`}
        onClick={(e: MouseEvent<HTMLAnchorElement>) => {
          if (e.button === 0) {
            e.preventDefault();
            setIsOpen(true);
            setCurrentPicture(data.id);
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
