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
  switchPicture: () => {},
  modalsInSwitch: { current: false },
  isOpen: false,
  setIsOpen: () => {},
});

export default function ListPictures({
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
}: {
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
}) {
  const step = 18;
  const [pictures, setPictures] = useState<PictureListItem[]>([]);
  const [fullPictureInfo, setFullPictureInfo] = useState<pgFullPicture[]>([]);
  const [page, setPage] = useState<number>(0);
  const [isEnded, setIsEnded] = useState<boolean>(false);
  const fetchInProgressRef = useRef<boolean>(false);
  const [currentPicture, setCurrentPicture] = useState<number | null>(null);
  const pathname = usePathname();
  const [initialPage] = useState(pathname);
  const modalsInSwitch = useRef<boolean>(false);
  const [isOpen, setIsOpen] = useState(false);
  const { modalsCount } = useContext(ModalContext);
  const openedProgrammatically = useRef(false); // Track if the modal was opened programmatically
  const scrollRef = useRef<{
    getScrollTop: () => number;
    setTranslate: (value: string) => void;
  } | null>(null);
  const masonryContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      console.log("Modal is mounted, ref is ready:", scrollRef.current);
    }
  }, [isOpen]); // run when modal opens

  const swipeHandlers = useSwipeable({
    onSwipedLeft: () => {
      if (
        pictures[pictures.findIndex((obj) => obj.id === currentPicture) + 1] &&
        modalsCount < 2
      )
        switchPicture("next");
    },
    onSwipedRight: () => {
      if (
        pictures[pictures.findIndex((obj) => obj.id === currentPicture) - 1] &&
        modalsCount < 2
      )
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
  }, []);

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

  useEffect(() => {
    if (window.location.pathname.startsWith("/picture/") && multiplePictures) {
      window.history.back();
    }
  }, [multiplePictures]);

  useEffect(() => {
    if (!pathname.startsWith("/picture/")) {
      setCurrentPicture(null);
    }
  }, [pathname]);

  const switchPicture = (picture: "next" | "previous") => {
    modalsInSwitch.current = true;

    if (picture === "next" && currentPicture !== null)
      setCurrentPicture(
        pictures[pictures.findIndex((obj) => obj.id === currentPicture) + 1].id,
      );
    else if (picture === "previous" && currentPicture !== null)
      setCurrentPicture(
        pictures[pictures.findIndex((obj) => obj.id === currentPicture) - 1].id,
      );
    else setCurrentPicture(null);

    if (
      !pictures[pictures.findIndex((obj) => obj.id === currentPicture) + 4] &&
      !isEnded
    )
      setPage((prevPage) => prevPage + step);

    modalsInSwitch.current = false;
  };

  useEffect(() => {
    if (isOpen) {
      openedProgrammatically.current = true;
      if (currentPicture && window.location.pathname !== `/picture/${currentPicture}`) {
        window.history.pushState({}, "", `/picture/${currentPicture}`);
      }
    } else if (!isOpen && openedProgrammatically.current) {
      window.history.pushState({}, "", initialPage);
      openedProgrammatically.current = false;
    }
  }, [isOpen, initialPage, currentPicture]);

  // Handler for the history buttons (back/forward)
  useEffect(() => {
    const handlePopState = () => {
      if (isOpen) {
        setIsOpen(false);
        openedProgrammatically.current = false;
      }

      // If URL is /picture/:id, and id equals currentPicture, open the modal
      if (window.location.pathname === `/picture/${currentPicture}`) {
        setIsOpen(true);
        openedProgrammatically.current = true; // Mark as opened programmatically
      }
    };

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [isOpen, currentPicture]);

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
          switchPicture,
          modalsInSwitch,
          isOpen,
          setIsOpen,
        }}
      >
        {isOpen && currentPicture && (
          <ModalBackground
            isOpen={isOpen || modalsInSwitch?.current}
            setIsOpen={setIsOpen}
            closeOnOutsideClick
            fullHeight={true}
            swipeHandlers={swipeHandlers}
          >
            <Modal
              isOpen={isOpen}
              setIsOpen={setIsOpen}
              isPicture={true}
              withCloseButton={true}
              backgroundVisible={false}
            >
              {pictures[
                pictures.findIndex((obj) => obj.id === currentPicture) - 1
              ] && (
                <div className="hidden md:block fixed left-4 top-1/2 -translate-y-1/2">
                  <RoundedButton
                    icon={faArrowLeft}
                    onClick={() => switchPicture("previous")}
                  />
                </div>
              )}
              {pictures[
                pictures.findIndex((obj) => obj.id === currentPicture) + 1
              ] && (
                <div className="hidden md:block fixed right-4 top-1/2 -translate-y-1/2">
                  <RoundedButton
                    icon={faArrowRight}
                    onClick={() => switchPicture("next")}
                  />
                </div>
              )}
              {pictures[pictures.findIndex((obj) => obj.id === currentPicture)]
                .is_published ? (
                <PictureView
                  key={`published-${currentPicture}-${pictures[pictures.findIndex((obj) => obj.id === currentPicture)].is_published}`}
                  id={currentPicture}
                  image={
                    pictures[
                      pictures.findIndex((obj) => obj.id === currentPicture)
                    ].image
                  }
                  aspectRatio={
                    pictures[
                      pictures.findIndex((obj) => obj.id === currentPicture)
                    ].aspect_ratio
                  }
                  previewHash={
                    blurHashToDataURL(
                      pictures[
                        pictures.findIndex((obj) => obj.id === currentPicture)
                      ].preview_hash,
                    ) ?? ""
                  }
                  initialAnimation="fadeIn"
                />
              ) : (
                <UnpublishedPictureView
                  key={`unpublished-${currentPicture}-${pictures[pictures.findIndex((obj) => obj.id === currentPicture)].is_published}`}
                  id={currentPicture}
                  image={
                    pictures[
                      pictures.findIndex((obj) => obj.id === currentPicture)
                    ].image
                  }
                  aspectRatio={
                    pictures[
                      pictures.findIndex((obj) => obj.id === currentPicture)
                    ].aspect_ratio
                  }
                  previewHash={
                    blurHashToDataURL(
                      pictures[
                        pictures.findIndex((obj) => obj.id === currentPicture)
                      ].preview_hash,
                    ) ?? ""
                  }
                  initialAnimation="fadeIn"
                />
              )}
            </Modal>
          </ModalBackground>
        )}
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
            else if (previewId)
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
