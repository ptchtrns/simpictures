"use client";

import PictureView from "./Picture";
import {
  Dispatch,
  RefObject,
  SetStateAction,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import UnpublishedPictureView from "./UnpublishedPicture";
import SubmissionPictureView from "./SubmissionPicture";
import PictureSkeleton from "./PictureSkeleton";
import { blurHashToDataURL } from "@/lib/pixelsToBase64";
import axios from "axios";
import throttle from "@/lib/throttle";
import { LoadingAnimationCircle } from "@/app/components/LoadingAnimation";
import PicturePreviewView from "./PicturePreview";
import PictureIcon from "./PictureIcon";
import dynamic from "next/dynamic";
import { pgFullPicture } from "@/app/types/data/pgPicture";
import { usePathname } from "next/navigation";
import { useSwipeable } from "react-swipeable";
import { ModalContext } from "@/app/components/ModalWrapper";
import ModalBackground from "@/app/components/ModalBackground";
import Modal from "@/app/components/Modal";
import { RoundedButton } from "@/app/components/styledComponents/RoundedButton";
import { faArrowLeft, faArrowRight } from "@fortawesome/free-solid-svg-icons";
import setMeta, { MetadataObject } from "@/lib/setMetadata";
import locationPrefixConverter from "@/lib/locationPrefixConverter";
import { imageSizes } from "@/lib/imageSizes";
import { setViewportMeta, ViewportObject } from "@/lib/setViewport";
import { validate as isValidUUID } from "uuid";
import { AuthContext } from "../AuthWrapper";

const ResponsiveMasonry = dynamic(
  () => import("react-responsive-masonry").then((mod) => mod.ResponsiveMasonry),
  {
    ssr: false,
  },
);
const Masonry = dynamic(
  () => import("react-responsive-masonry").then((mod) => mod.default),
  {
    ssr: false,
  },
);

export type PictureListItem = {
  id: number;
  is_published: boolean;
  user_id?: number;
  image: string;
  aspect_ratio: string;
  preview_hash: string;
  username: string;
  pfp_preview_hash: string;
  pfp: string;
  created_at: Date;
  aircraft_registration: string;
  aircraft_code: string;
  location_prefix: string;
  location_airport_icao: string | null;
  location_string: string | null;
  is_highlighted: boolean;
  moderation_status: "rejected" | null;
  preview_uuid: string;
};
export const PicturesContext = createContext<{
  initialPage: string;
  pictures: PictureListItem[];
  setPictures: Dispatch<SetStateAction<PictureListItem[]>>;
  fullPictureInfo: pgFullPicture[];
  setFullPictureInfo: Dispatch<SetStateAction<pgFullPicture[]>>;
  setPage: Dispatch<SetStateAction<number>>;
  setListStyle?: Dispatch<SetStateAction<"list" | "masonry">>;
  resetFetch: () => void;
  currentPicture: number | null;
  setCurrentPicture: Dispatch<SetStateAction<number | null>>;
  setCurrentPictureUuid: Dispatch<SetStateAction<string | null>>;
  switchPicture: (picture: "next" | "previous") => void;
  modalsInSwitch: RefObject<boolean>;
  isOpen: boolean;
  setIsOpen: Dispatch<SetStateAction<boolean>>;
}>({
  initialPage: "",
  pictures: [],
  setPictures: () => {},
  fullPictureInfo: [],
  setFullPictureInfo: () => {},
  setPage: () => {},
  setListStyle: () => {},
  resetFetch: () => {},
  currentPicture: null,
  setCurrentPicture: () => {},
  setCurrentPictureUuid: () => {},
  switchPicture: () => {},
  modalsInSwitch: { current: false },
  isOpen: false,
  setIsOpen: () => {},
});

export default function ListPictures({
  initialPage,
  filter,
  isPublished = "published",
  submissionMode,
  inverted,
  multiplePictures = true,
  listStyle = "masonry",
  setListStyle,
  previewId,
  highlighted = false,
  onResetFetch,
  initialMetadata,
  initialViewport,
}: {
  initialPage: string;
  filter: string;
  isPublished?:
    | "published"
    | "unpublished"
    | "unpublishedWithoutRejected"
    | "all";
  submissionMode?: boolean;
  inverted?: boolean;
  multiplePictures?: boolean;
  listStyle?: "list" | "masonry";
  setListStyle?: Dispatch<SetStateAction<"list" | "masonry">>;
  previewId?: string;
  highlighted?: boolean;
  onResetFetch?: (resetFetch: () => void) => void;
  initialMetadata?: MetadataObject;
  initialViewport?: ViewportObject;
}) {
  const step = 18;
  const [pictures, setPictures] = useState<PictureListItem[]>([]);
  const [fullPictureInfo, setFullPictureInfo] = useState<pgFullPicture[]>([]);
  const [page, setPage] = useState<number>(0);
  const [isEnded, setIsEnded] = useState<boolean>(false);
  const fetchInProgressRef = useRef<boolean>(false);
  const [currentPicture, setCurrentPicture] = useState<number | null>(null);
  const [currentPictureUuid, setCurrentPictureUuid] = useState<string | null>(
    null,
  );
  const pathname = usePathname();
  const modalsInSwitch = useRef<boolean>(false);
  const [isOpen, setIsOpen] = useState(false);
  const { modalsCount } = useContext(ModalContext);
  const { user } = useContext(AuthContext);
  const closedByUser = useRef(false);
  const masonryContainerRef = useRef<HTMLDivElement | null>(null);

  const swipeHandlers = useSwipeable({
    onSwipedLeft: () => {
      const currentIndex = pictures.findIndex(
        (obj) => obj.id == currentPicture,
      );
      if (pictures[currentIndex + 1] && modalsCount < 2) switchPicture("next");
    },
    onSwipedRight: () => {
      const currentIndex = pictures.findIndex(
        (obj) => obj.id == currentPicture,
      );
      if (pictures[currentIndex - 1] && modalsCount < 2)
        switchPicture("previous");
    },
  });

  const fetchNextPage = useCallback(async () => {
    if (fetchInProgressRef.current) return;

    fetchInProgressRef.current = true;

    try {
      const picturesFetch: PictureListItem[] = (
        await axios.get("/api/v1/pictures", {
          params: {
            skip: page,
            limit: step,
            isPublished,
            inverted,
            preview_id: previewId,
            highlighted,
            ...JSON.parse(filter),
          },
        })
      ).data;

      if (picturesFetch.length === 0) {
        setIsEnded(true);
      } else {
        setPictures((prevPictures) => [...prevPictures, ...picturesFetch]);

        const pictureIds = picturesFetch.map((p) => p.id);

        const fullPictureInfoFetch: pgFullPicture[] = (
          await axios.get("/api/v1/picture", {
            params: {
              id: pictureIds,
            },
            paramsSerializer: {
              indexes: null,
            },
          })
        ).data;

        setFullPictureInfo((prev) => [...prev, ...fullPictureInfoFetch]);
      }
    } finally {
      fetchInProgressRef.current = false;
    }
  }, [page, filter, isPublished, inverted, previewId, highlighted]);

  const resetFetch = useCallback(() => {
    setPictures([]);
    setPage(0);
    setIsEnded(false);
    fetchInProgressRef.current = false;
    window.history.pushState({}, "", initialPage);
  }, [initialPage]);

  useEffect(() => {
    if (onResetFetch) {
      onResetFetch(resetFetch);
    }
  }, [onResetFetch, resetFetch]);

  useEffect(() => {
    if (!isEnded && !fetchInProgressRef.current) {
      fetchNextPage();
    }
  }, [page, isEnded, filter, isPublished, fetchNextPage]);

  const handleScroll = throttle(() => {
    if (
      window.innerHeight + document.documentElement.scrollTop + 3000 >=
        document.documentElement.offsetHeight &&
      !fetchInProgressRef.current &&
      !isEnded
    ) {
      setPage((prevPage) => prevPage + step);
    }
  }, 300);

  useEffect(() => {
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  /* This fixes resizing for masonry for some reason */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [_windowWidth, setWindowWidth] = useState(
    typeof window !== "undefined" ? window.innerWidth : 0,
  );
  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  /* This is all switching between picture modals and pages logic */

  const switchPicture = (picture: "next" | "previous") => {
    modalsInSwitch.current = true;

    if (picture === "next" && currentPicture !== null) {
      const pic =
        pictures[pictures.findIndex((obj) => obj.id == currentPicture) + 1];
      setCurrentPicture(pic.id);
      setCurrentPictureUuid(pic.preview_uuid);
    } else if (picture === "previous" && currentPicture !== null) {
      const pic =
        pictures[pictures.findIndex((obj) => obj.id == currentPicture) - 1];
      setCurrentPicture(pic.id);
      setCurrentPictureUuid(pic.preview_uuid);
    } else {
      setCurrentPicture(null);
      setCurrentPictureUuid(null);
    }

    if (
      !pictures[pictures.findIndex((obj) => obj.id == currentPicture) + 4] &&
      !isEnded
    )
      setPage((prevPage) => prevPage + step);

    modalsInSwitch.current = false;
  };

  useEffect(() => {
    const idx = fullPictureInfo.findIndex((p) => p.id == currentPicture);
    if (idx === -1) return;
    const picture = fullPictureInfo[idx];
    if (
      currentPicture &&
      ((picture.is_published &&
        window.location.pathname !== `/picture/${currentPicture}`) ||
        (!picture.is_published &&
          window.location.pathname !==
            `/picture/preview/${currentPictureUuid}`))
    ) {
      if (picture.is_published)
        window.history.pushState({}, "", `/picture/${currentPicture}`);
      else
        window.history.pushState(
          {},
          "",
          `/picture/preview/${picture.preview_uuid}`,
        );
    }
  }, [initialPage, currentPicture, currentPictureUuid, fullPictureInfo]);

  useEffect(() => {
    if (pathname == initialPage) {
      setCurrentPicture(null);
      setCurrentPictureUuid(null);
    }
  }, [pathname, initialPage]);

  useEffect(() => {
    if (!isOpen && pathname != initialPage && currentPicture) {
      if (closedByUser.current) {
        closedByUser.current = false;
        window.history.pushState({}, "", initialPage);
      } else {
        window.history.back();
      }
    }
  }, [isOpen, pathname, currentPicture, initialPage]);

  useEffect(() => {
    const onPopState = () => {
      const path = window.location.pathname;

      if (path.startsWith("/picture/preview")) {
        setIsOpen(true);
        const uuid = path.split("/picture/preview/")[1];
        const idx = fullPictureInfo.findIndex((p) => p.preview_uuid == uuid);
        if (idx === -1) return;
        const picture = fullPictureInfo[idx];
        setCurrentPicture(picture.id);
        setCurrentPictureUuid(picture.preview_uuid);
      } else if (path.startsWith("/picture/")) {
        setIsOpen(true);
        const id = Number(path.split("/picture/")[1]);
        const idx = fullPictureInfo.findIndex((p) => p.id == id);
        if (idx === -1) return;
        const picture = fullPictureInfo[idx];
        setCurrentPicture(id);
        setCurrentPictureUuid(picture.preview_uuid);
      } else if (path === initialPage) {
        setIsOpen(false);
      }
    };

    window.addEventListener("popstate", onPopState);

    return () => {
      window.removeEventListener("popstate", onPopState);
    };
  }, [fullPictureInfo, pictures, currentPicture, initialPage, currentPicture]);

  useEffect(() => {
    if (pathname != initialPage && pathname.startsWith("/picture/preview/")) {
      const uuid = pathname.split("/picture/preview/")[1];
      const idx = fullPictureInfo.findIndex((p) => p.preview_uuid == uuid);
      if (idx === -1) return;
      const picture = fullPictureInfo[idx];
      if (
        isValidUUID(uuid) &&
        ((fetchInProgressRef.current && pictures.length == 0) ||
          fullPictureInfo.findIndex((p) => p.preview_uuid == uuid) !== -1)
      ) {
        setCurrentPicture(picture.id);
        setCurrentPictureUuid(uuid);
        setIsOpen(true);
      } else if (pathname != initialPage) {
        window.location.reload();
      }
    } else if (pathname != initialPage && pathname.startsWith("/picture/")) {
      const parts = pathname.split("/");
      const id = Number(parts[2]);
      if (
        !isNaN(id) &&
        ((fetchInProgressRef.current && pictures.length == 0) ||
          fullPictureInfo.findIndex((p) => p.id == id) !== -1)
      ) {
        setCurrentPicture(id);
        const idx = fullPictureInfo.findIndex((p) => p.id == id);
        if (idx === -1) return;
        const picture = pictures[idx];
        setCurrentPictureUuid(picture.preview_uuid);
        setIsOpen(true);
      } else if (pathname != initialPage) {
        window.location.reload();
      }
    }
  }, [fullPictureInfo, pictures, pathname, initialPage]);

  useEffect(() => {
    // This sets meatadata and viewport according to the current pictures opened
    if (pathname != initialPage && pathname.startsWith("/picture/")) {
      const idx = fullPictureInfo.findIndex((p) => p.id == currentPicture);
      if (idx === -1) return;

      const picture = fullPictureInfo[idx];
      const rawKeywords = [
        picture.flightsim_name,
        picture.flightsim_short_name,
        picture.aircraft_name,
      ];

      if (picture.departure_airport_id && picture.arrival_airport_id) {
        rawKeywords.push(
          picture.departure_airport_icao,
          picture.departure_airport_name,
          picture.arrival_airport_icao,
          picture.arrival_airport_name,
        );
      }

      if (picture.airline_id) rawKeywords.push(picture.airline_name);
      if (picture.callsign) rawKeywords.push(picture.callsign);
      if (picture.aircraft_registration)
        rawKeywords.push(picture.aircraft_registration);

      picture.addons.forEach((addon) => rawKeywords.push(addon.name));

      const keywords = rawKeywords.filter(
        (kw): kw is string => typeof kw === "string" && kw.length > 0,
      );

      const metadataObject: MetadataObject = {
        title: picture.is_published
          ? `${picture.aircraft_registration || picture.aircraft_code} ${locationPrefixConverter(picture.location_prefix)} ${picture.location_airport_icao ?? picture.location_string}`
          : `Picture by ${picture.user_username} (Preview)`,
        author: picture.user_username,
        description: picture.description,
        keywords,
        openGraph: {
          title: `${locationPrefixConverter(picture.location_prefix)} ${picture.location_airport_icao ? picture.location_airport_name + " (" + picture.location_airport_icao + ")" : picture.location_string}`,
          description: picture.description,
          url: picture.is_published
            ? "https://simpictures.com/picture/" + picture.id
            : "https://simpictures.com/picture/preview/" + picture.preview_uuid,
          images: [
            {
              url: `https://d1ikoftgz8tdc3.cloudfront.net/${picture.image}.jpg`,
              type: "image/jpeg",
              width: imageSizes(picture.aspect_ratio).full.width,
              height: imageSizes(picture.aspect_ratio).full.height,
              alt: `${locationPrefixConverter(picture.location_prefix)} ${picture.location_airport_icao ? picture.location_airport_name + " (" + picture.location_airport_icao + ")" : picture.location_string}`,
            },
          ],
          siteName: "SimPictures",
          locale: "en_US",
          license: picture.usage_outside
            ? "https://creativecommons.org/licenses/by-nd/4.0/"
            : "All Rights Reserved",
          type: "article",
        },
        article: {
          publishedTime: new Date(picture.created_at).toISOString(),
          author: picture.user_username,
        },
      };

      const viewportMetaObject = {
        themeColor: "#" + picture.accent_color,
      };

      setMeta(metadataObject);
      setViewportMeta(viewportMetaObject);
    } else {
      if (initialMetadata) setMeta(initialMetadata);
      if (initialViewport) setViewportMeta(initialViewport);
    }
  }, [
    initialPage,
    pathname,
    currentPicture,
    fullPictureInfo,
    initialMetadata,
    initialViewport,
  ]);

  /* End of switching between picture modals and pages logic */

  return (
    <div style={{ overflowAnchor: "none" }}>
      <PicturesContext.Provider
        value={{
          initialPage,
          pictures,
          setPictures,
          fullPictureInfo,
          setFullPictureInfo,
          setPage,
          setListStyle,
          resetFetch,
          currentPicture,
          setCurrentPicture,
          setCurrentPictureUuid,
          switchPicture,
          modalsInSwitch,
          isOpen,
          setIsOpen,
        }}
      >
        {isOpen &&
          currentPicture &&
          pictures.length > 0 &&
          (() => {
            const idx = pictures.findIndex((p) => p.id == currentPicture);
            if (idx === -1) return null;

            const picture = pictures[idx];
            const hasPrev = idx > 0;
            const hasNext = idx < pictures.length - 1;

            return (
              <ModalBackground
                isOpen={isOpen}
                setIsOpen={setIsOpen}
                closeOnOutsideClick
                fullHeight
                swipeHandlers={swipeHandlers}
                onCloseByUser={() => {
                  closedByUser.current = true;
                }}
              >
                <Modal
                  isOpen={isOpen}
                  setIsOpen={setIsOpen}
                  isPicture
                  withCloseButton
                  backgroundVisible={false}
                  onCloseByUser={() => {
                    closedByUser.current = true;
                  }}
                >
                  {hasPrev && (
                    <div className="hidden sm:block fixed left-2 md:left-4 top-1/2 -translate-y-1/2">
                      <RoundedButton
                        icon={faArrowLeft}
                        onClick={() => switchPicture("previous")}
                      />
                    </div>
                  )}
                  {hasNext && (
                    <div className="hidden sm:block fixed right-2 md:right-4 top-1/2 -translate-y-1/2">
                      <RoundedButton
                        icon={faArrowRight}
                        onClick={() => switchPicture("next")}
                      />
                    </div>
                  )}

                  {picture.is_published ? (
                    <PictureView
                      key={`published-${currentPicture}-${picture.is_published}`}
                      id={currentPicture}
                      image={picture.image}
                      aspectRatio={picture.aspect_ratio}
                      previewHash={
                        blurHashToDataURL(picture.preview_hash) ?? ""
                      }
                      initialAnimation="fadeIn"
                    />
                  ) : (
                    <UnpublishedPictureView
                      key={`unpublished-${currentPicture}-${picture.is_published}`}
                      id={currentPicture}
                      image={picture.image}
                      aspectRatio={picture.aspect_ratio}
                      previewHash={
                        blurHashToDataURL(picture.preview_hash) ?? ""
                      }
                      initialAnimation="fadeIn"
                    />
                  )}
                </Modal>
              </ModalBackground>
            );
          })()}
        {listStyle === "list" &&
          pictures.map((picture, index) => {
            const previewHash = picture.preview_hash;
            const dataURL = blurHashToDataURL(previewHash) || "";
            if (submissionMode)
              return (
                <SubmissionPictureView
                  id={picture.id}
                  key={picture.id.toString() + "-" + index}
                  initialAnimation={!multiplePictures ? "none" : "slideInUp"}
                />
              );
            else if (picture.is_published)
              return (
                <PictureView
                  id={picture.id}
                  key={picture.id.toString() + "-" + index}
                  image={picture.image}
                  aspectRatio={picture.aspect_ratio}
                  previewHash={dataURL}
                  initialAnimation={!multiplePictures ? "none" : "slideInUp"}
                />
              );
            else if (previewId && user?.id != picture.user_id)
              return (
                <PicturePreviewView
                  id={picture.id}
                  key={picture.id.toString() + "-" + index}
                  image={picture.image}
                  aspectRatio={picture.aspect_ratio}
                  previewHash={dataURL}
                  initialAnimation={!multiplePictures ? "none" : "slideInUp"}
                />
              );
            else
              return (
                <UnpublishedPictureView
                  id={picture.id}
                  key={picture.id.toString() + "-" + index}
                  image={picture.image}
                  aspectRatio={picture.aspect_ratio}
                  previewHash={dataURL}
                  initialAnimation={!multiplePictures ? "none" : "slideInUp"}
                />
              );
          })}
        {listStyle === "masonry" && (
          <div
            ref={masonryContainerRef}
            tabIndex={0}
            onKeyDown={(e) => {
              if (!masonryContainerRef.current) return;

              if (e.key === "Tab") {
                const focusable = Array.from(
                  masonryContainerRef.current.querySelectorAll<HTMLElement>(
                    "button, [href]",
                  ),
                ).sort(
                  (a, b) =>
                    parseInt(b.dataset.id!, 10) - parseInt(a.dataset.id!, 10),
                );

                const currentIndex = focusable.indexOf(
                  document.activeElement as HTMLElement,
                );
                let nextIndex;

                if (e.shiftKey) {
                  // Move backward
                  if (currentIndex > 0) {
                    e.preventDefault(); // prevent default tabbing
                    nextIndex = currentIndex - 1;
                  } else {
                    // Allow Shift+Tab to move to the previous element outside
                    return;
                  }
                } else {
                  // Move forward
                  if (currentIndex < focusable.length - 1) {
                    e.preventDefault(); // prevent default tabbing
                    nextIndex = currentIndex + 1;
                  } else {
                    // Allow Tab to move to the next element outside
                    return;
                  }
                }

                if (nextIndex !== null) {
                  (focusable[nextIndex] as HTMLElement).focus();
                }
              }
            }}
          >
            <ResponsiveMasonry columnsCountBreakPoints={{ 350: 2, 900: 3 }}>
              <Masonry gutter="6px">
                {pictures.map((picture, index) => {
                  return (
                    <PictureIcon
                      key={picture.id.toString() + "-" + index}
                      data={picture}
                    />
                  );
                })}
              </Masonry>
            </ResponsiveMasonry>
          </div>
        )}
        {!isEnded && multiplePictures && (
          <div className="mt-24">
            <LoadingAnimationCircle />
          </div>
        )}
        {pictures.length !== 1 && !multiplePictures && listStyle === "list" && (
          <div className="block-element with-border">
            <PictureSkeleton />
          </div>
        )}
      </PicturesContext.Provider>
    </div>
  );
}
