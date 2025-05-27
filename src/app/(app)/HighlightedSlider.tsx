import { useEffect, useRef, useState, useCallback } from "react";
import { PictureListItem } from "./components/picture/ListPictures";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faChevronLeft,
  faChevronRight,
} from "@fortawesome/free-solid-svg-icons";
import axios from "axios";
import Link from "next/link";
import ImageDisplay from "./components/picture/ImageDisplay";
import { pgFullPicture } from "../types/data/pgPicture";
import locationPrefixConverter from "@/lib/locationPrefixConverter";
import ReadMore from "../components/ReadMore";
import SanitizeContent from "../components/SanitizeContent";
import Image from "next/image";
import { pfpWithPreview } from "@/lib/profileImages";
import PaginationDots from "../components/PaginationDots";

const HighlightedSlider = () => {
  const [highlightedPictures, setHighlightedPictures] = useState<
    PictureListItem[]
  >([]);
  const [fullHighlightedPictures, setFullHighlightedPictures] = useState<
    pgFullPicture[]
  >([]);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [highlightedHeight, setHighlightedHeight] = useState<number | "auto">(
    "auto",
  );
  const [highlightedPictureHeight, setHighlightedPictureHeight] = useState<
    number | "auto"
  >("auto");
  const highlightedRefs = useRef<(HTMLDivElement | null)[]>([]);
  const highlightedPictureLinkRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const sliderRef = useRef<HTMLDivElement | null>(null);
  const [isHovered, setIsHovered] = useState(false);

  const scrollToHighlighted = useCallback((index: number) => {
    const slider = document.getElementById("highlighted-slider");
    if (slider) {
      const child = slider.children[index];
      if (child) {
        const leftButton = document.getElementById("left-button");
        const rightButton = document.getElementById("right-button");
        if (leftButton && rightButton) {
          (leftButton as HTMLButtonElement).disabled = true;
          (rightButton as HTMLButtonElement).disabled = true;
        }
        slider.scrollTo({
          left: child.clientWidth * index,
          behavior: "smooth",
        });
        setTimeout(() => {
          if (leftButton && rightButton) {
            (leftButton as HTMLButtonElement).disabled = false;
            (rightButton as HTMLButtonElement).disabled = false;
          }
        }, 400);
      }
    }
  }, []);
  
  useEffect(() => {
    const updateWidth = () => {
      const slider = document.getElementById("highlighted-slider");
      if (slider) {
        const child = slider.children[highlightedIndex];
        if (child) {
          slider.scrollTo({
            left: child.clientWidth * highlightedIndex,
            behavior: "smooth",
          });
        }
      }
    }

    window.addEventListener("resize", updateWidth);
    return () => {
      window.removeEventListener("resize", updateWidth);
    }
  }, [highlightedIndex]);

  const checkSizes = useCallback(() => {
    if (
      highlightedRefs.current[highlightedIndex] &&
      highlightedPictureLinkRefs.current[highlightedIndex]
    ) {
      setHighlightedHeight(
        highlightedRefs.current[highlightedIndex]!.offsetHeight,
      );
      setHighlightedPictureHeight(
        highlightedPictureLinkRefs.current[highlightedIndex]!.offsetHeight,
      );
    }
  }, [highlightedIndex]);

  useEffect(() => {
    const fetchHighlighted = async () => {
      const newHighlightedPictures = await axios.get(
        "/api/v1/pictures?highlighted=true&limit=8",
      );
      setHighlightedPictures(newHighlightedPictures.data);

      const pictureIds = (newHighlightedPictures.data as PictureListItem[]).map(
        (p) => p.id,
      );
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
      setFullHighlightedPictures(fullPictureInfoFetch);
    };

    fetchHighlighted();
  }, []);

  useEffect(() => {
    setTimeout(checkSizes, 200);
  }, [
    highlightedIndex,
    highlightedPictures,
    fullHighlightedPictures,
    checkSizes,
  ]);

  useEffect(() => {
    window.addEventListener("resize", checkSizes);
    return () => {
      window.removeEventListener("resize", checkSizes);
    };
  }, [checkSizes]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (!isHovered && window.scrollY === 0) {
        const newIndex =
          highlightedIndex === highlightedPictures.length - 1
            ? 0
            : highlightedIndex + 1;
        setHighlightedIndex(newIndex);
        scrollToHighlighted(newIndex);
      }
    }, 2500);

    return () => clearInterval(interval);
  }, [
    isHovered,
    highlightedPictures.length,
    scrollToHighlighted,
    highlightedIndex,
  ]);

  useEffect(() => {
    const slider = sliderRef.current;
    if (slider) {
      const handleMouseEnter = () => setIsHovered(true);
      const handleMouseLeave = () => setIsHovered(false);
      const handleFocusIn = () => setIsHovered(true);
      const handleFocusOut = () => setIsHovered(false);

      slider.addEventListener("mouseenter", handleMouseEnter);
      slider.addEventListener("mouseleave", handleMouseLeave);
      slider.addEventListener("focusin", handleFocusIn);
      slider.addEventListener("focusout", handleFocusOut);

      return () => {
        slider.removeEventListener("mouseenter", handleMouseEnter);
        slider.removeEventListener("mouseleave", handleMouseLeave);
        slider.removeEventListener("focusin", handleFocusIn);
        slider.removeEventListener("focusout", handleFocusOut);
      };
    }
  }, []);

  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current !== null && touchEndX.current !== null) {
      const deltaX = touchStartX.current - touchEndX.current;

      if (Math.abs(deltaX) > 50) {
        if (deltaX > 0) {
          // Swipe left
          const newIndex =
            highlightedIndex === highlightedPictures.length - 1
              ? 0
              : highlightedIndex + 1;
          setHighlightedIndex(newIndex);
          scrollToHighlighted(newIndex);
        } else {
          // Swipe right
          const newIndex =
            highlightedIndex === 0
              ? highlightedPictures.length - 1
              : highlightedIndex - 1;
          setHighlightedIndex(newIndex);
          scrollToHighlighted(newIndex);
        }
      }
    }

    touchStartX.current = null;
    touchEndX.current = null;
  };

  return (
    <>
      <div
        className={`relative`}
        ref={sliderRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <button
          className="absolute left-0 top-0 pl-4 md:pl-8 pr-16 md:pr-36 z-[5] opacity-0 focus-visible:opacity-100 hover:opacity-100 transition-all duration-300 bg-gradient-to-r from-black/25 to-transparent rounded-xl"
          style={{ height: highlightedPictureHeight }}
          onClick={() => {
            const newIndex =
              highlightedIndex === 0
                ? highlightedPictures.length - 1
                : Math.max(highlightedIndex - 1, 0);
            setHighlightedIndex(newIndex);
            scrollToHighlighted(newIndex);
          }}
        >
          <FontAwesomeIcon
            icon={faChevronLeft}
            className="text-2xl text-white"
            style={{ filter: "drop-shadow(4px 4px 8px rgba(0, 0, 0, 0.8))" }}
          />
        </button>
        <div
          id="highlighted-slider"
          className="overflow-y-hidden overflow-x-hidden flex items-start transition-all duration-300"
          style={{ height: highlightedHeight }}
        >
          {highlightedPictures.length ? (
            highlightedPictures.map(
              (highlightedPicture: PictureListItem, index: number) => {
                const fullHighlightedPicture = fullHighlightedPictures[index];
                return (
                  <div
                    id={`highlighted-picture-${index}`}
                    key={`highlighted-picture-${index}`}
                    className="flex-shrink-0 w-full px-0.5"
                    ref={(el) => {
                      highlightedRefs.current[index] = el;
                    }}
                    tabIndex={index === highlightedIndex ? 0 : -1}
                  >
                    <div className="block-element with-border with-rounded">
                      <Link
                        href={`${process.env.NEXT_PUBLIC_BASE_URL}/picture/${highlightedPicture.id}`}
                        ref={(el) => {
                          highlightedPictureLinkRefs.current[index] = el;
                        }}
                        tabIndex={index === highlightedIndex ? 0 : -1}
                      >
                        <ImageDisplay
                          priority={true}
                          image={highlightedPicture.image}
                          alt={
                            fullHighlightedPicture
                              ? `${locationPrefixConverter(fullHighlightedPicture.location_prefix)} ${fullHighlightedPicture.location_airport_icao ? fullHighlightedPicture.location_airport_name + " (" + fullHighlightedPicture.location_airport_icao + ")" : fullHighlightedPicture.location_string}`
                              : "Loading"
                          }
                          aspectRatio={highlightedPicture.aspect_ratio}
                          previewHash={highlightedPicture.preview_hash}
                        />
                      </Link>
                      {fullHighlightedPicture ? (
                        <div className="p-4">
                          <div
                            className="whitespace-nowrap overflow-hidden text-ellipsis flex items-center text-lg"
                            style={{ width: "100%" }}
                          >
                            <span className="">
                              {locationPrefixConverter(
                                fullHighlightedPicture.location_prefix,
                              )}
                              {fullHighlightedPicture.location_airport_icao ? (
                                <>
                                  &nbsp;
                                  <span>
                                    {
                                      fullHighlightedPicture.location_airport_icao
                                    }
                                  </span>
                                </>
                              ) : (
                                <span>
                                  &nbsp;{fullHighlightedPicture.location_string}
                                </span>
                              )}
                            </span>
                          </div>
                          <div className="mt-1">
                            {fullHighlightedPicture.description && (
                              <ReadMore
                                maxLines={2}
                                onToggle={() => setTimeout(checkSizes, 200)}
                              >
                                <SanitizeContent
                                  data={
                                    fullHighlightedPicture.description as string
                                  }
                                  className="text-md block"
                                />
                              </ReadMore>
                            )}
                          </div>
                          <Link
                            href={`/member/${fullHighlightedPicture.user_username}`}
                            className="inline-flex gap-2 mt-3"
                            tabIndex={index === highlightedIndex ? 0 : -1}
                          >
                            <div className="relative size-6 rounded-full">
                              <Image
                                {...pfpWithPreview(
                                  fullHighlightedPicture.user_pfp,
                                  fullHighlightedPicture.user_pfp_preview_hash,
                                )}
                                fill
                                alt={
                                  fullHighlightedPicture.user_username +
                                  " profile picture"
                                }
                                quality={100}
                                className="rounded-full"
                              />
                            </div>
                            <span>{fullHighlightedPicture.user_username}</span>
                          </Link>
                        </div>
                      ) : (
                        <div className="p-4 flex flex-col gap-2">
                          <div className="h-5 max-w-full w-36 background-color-secondary rounded-lg with-rounded animate-pulse"></div>
                          <div className="h-4 max-w-full w-56 background-color-secondary rounded-xl with-rounded animate-pulse"></div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              },
            )
          ) : (
            <div className="block-element w-full with-border with-rounded">
              <div>
                <div
                  className={`w-full relative background-color-secondary aspect-[16/9] rounded-[11px] animate-pulse`}
                ></div>
              </div>
              <div className="p-4 flex flex-col gap-2">
                <div className="h-5 max-w-full w-36 background-color-secondary rounded-lg with-rounded animate-pulse"></div>
                <div className="h-4 max-w-full w-56 background-color-secondary rounded-xl with-rounded animate-pulse"></div>
              </div>
            </div>
          )}
        </div>
        <button
          className="absolute right-0 top-0 pr-4 md:pr-8 pl-16 md:pl-36 z-[5] opacity-0 focus-visible:opacity-100 hover:opacity-100 transition-all duration-300 bg-gradient-to-l from-black/25 to-transparent rounded-xl"
          style={{ height: highlightedPictureHeight }}
          onClick={() => {
            const newIndex =
              highlightedIndex === highlightedPictures.length - 1
                ? 0
                : highlightedIndex + 1;
            setHighlightedIndex(newIndex);
            scrollToHighlighted(newIndex);
          }}
        >
          <FontAwesomeIcon
            icon={faChevronRight}
            className="text-2xl text-white"
            style={{ filter: "drop-shadow(4px 4px 8px rgba(0, 0, 0, 0.8))" }}
          />
        </button>
      </div>
      <div className="flex justify-center mt-4">
        <PaginationDots
          total={highlightedPictures.length}
          activeIndex={highlightedIndex}
          onDotClick={(index) => {
            setHighlightedIndex(index);
            scrollToHighlighted(index);
          }}
        />
      </div>
    </>
  );
};

export default HighlightedSlider;
