'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faChevronLeft,
  faChevronRight,
} from '@fortawesome/free-solid-svg-icons';
import Link from 'next/link';
import PictureLink, { ModalListContext } from '../picture/PictureLink';
import PictureDisplay from '../picture/PictureDisplay';
import type { PictureRow } from '@/db/queries/pictures';
import SanitizeContent from '@/components/common/SanitizeContent';
import Image from 'next/image';
import { generatePfpWithPreview } from '@/lib/utils/generatePfpWithPreview';
import PaginationDots from '../../common/PaginationDots';
import { useSwipeable } from 'react-swipeable';
import BlockElement from '@/components/common/BlockElement';
import SkeletonElement from '@/components/common/SkeletonElement';
import {
  getPictureTitle,
  getPictureTitleTemplate,
  hasTitleData,
} from '@simpictures/shared';

const HIGHLIGHTED_LIST = { status: 'highlighted' } as const;

export const HighlightedSlider = ({ data }: { data: PictureRow[] }) => {
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const highlightedPictureLinkRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const sliderRef = useRef<HTMLDivElement | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [highlightedPictureHeight, setHighlightedPictureHeight] = useState<
    number | 'auto'
  >('auto');

  const scrollToHighlighted = useCallback((index: number) => {
    const slider = document.getElementById('highlighted-slider');
    if (slider) {
      const child = slider.children[index];
      if (child) {
        const leftButton = document.getElementById('left-button');
        const rightButton = document.getElementById('right-button');
        if (leftButton && rightButton) {
          (leftButton as HTMLButtonElement).disabled = true;
          (rightButton as HTMLButtonElement).disabled = true;
        }
        const sliderWidth = sliderRef.current!.getBoundingClientRect().width;
        slider.scrollTo({
          left: sliderWidth * index,
          behavior: 'smooth',
        });
        setTimeout(() => {
          if (leftButton && rightButton) {
            (leftButton as HTMLButtonElement).disabled = false;
            (rightButton as HTMLButtonElement).disabled = false;
          }
        }, 400);
      }
      setHighlightedIndex(index);
    }
  }, []);

  useEffect(() => {
    const updateWidth = () => {
      const slider = document.getElementById('highlighted-slider');
      if (slider) {
        const child = slider.children[highlightedIndex];
        if (child) {
          slider.scrollTo({
            left: child.clientWidth * highlightedIndex,
          });
        }
      }
    };

    window.addEventListener('resize', updateWidth);
    return () => {
      window.removeEventListener('resize', updateWidth);
    };
  }, [highlightedIndex]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (!isHovered && window.scrollY === 0) {
        const newIndex =
          highlightedIndex === data.length - 1 ? 0 : highlightedIndex + 1;
        scrollToHighlighted(newIndex);
      }
    }, 2500);

    return () => clearInterval(interval);
  }, [isHovered, data.length, scrollToHighlighted, highlightedIndex]);

  useEffect(() => {
    const slider = sliderRef.current;
    if (slider) {
      const handleMouseEnter = () => setIsHovered(true);
      const handleMouseLeave = () => setIsHovered(false);
      const handleFocusIn = () => setIsHovered(true);
      const handleFocusOut = () => setIsHovered(false);

      slider.addEventListener('mouseenter', handleMouseEnter);
      slider.addEventListener('mouseleave', handleMouseLeave);
      slider.addEventListener('focusin', handleFocusIn);
      slider.addEventListener('focusout', handleFocusOut);

      return () => {
        slider.removeEventListener('mouseenter', handleMouseEnter);
        slider.removeEventListener('mouseleave', handleMouseLeave);
        slider.removeEventListener('focusin', handleFocusIn);
        slider.removeEventListener('focusout', handleFocusOut);
      };
    }
  }, []);

  const swipeHandlers = useSwipeable({
    onSwipedLeft: () => {
      const newIndex =
        highlightedIndex === data.length - 1 ? 0 : highlightedIndex + 1;
      scrollToHighlighted(newIndex);
    },
    onSwipedRight: () => {
      const newIndex =
        highlightedIndex === 0
          ? data.length - 1
          : Math.max(highlightedIndex - 1, 0);
      scrollToHighlighted(newIndex);
    },
  });

  useEffect(() => {
    const checkSizes = () => {
      if (highlightedPictureLinkRefs.current[highlightedIndex]) {
        setHighlightedPictureHeight(
          highlightedPictureLinkRefs.current[highlightedIndex]!.offsetHeight,
        );
      }
    };
    checkSizes();
    window.addEventListener('resize', checkSizes);
    return () => window.removeEventListener('resize', checkSizes);
  }, [setHighlightedPictureHeight, highlightedIndex]);

  return (
    <>
      <div {...swipeHandlers}>
        <div className="relative" ref={sliderRef}>
          <button
            className="absolute left-0 top-0 pl-4 md:pl-8 pr-16 md:pr-36 z-5 opacity-0 focus-visible:opacity-100 hover:opacity-100 transition-all duration-300 bg-linear-to-r from-black/25 to-transparent rounded-xl"
            aria-label="Previous slide"
            onClick={() => {
              const newIndex =
                highlightedIndex === 0
                  ? data.length - 1
                  : Math.max(highlightedIndex - 1, 0);
              scrollToHighlighted(newIndex);
            }}
            style={{ height: highlightedPictureHeight }}
          >
            <FontAwesomeIcon
              aria-hidden="true"
              icon={faChevronLeft}
              className="text-2xl text-white"
              style={{ filter: 'drop-shadow(4px 4px 8px rgba(0, 0, 0, 0.8))' }}
            />
          </button>
          <button
            className="absolute right-0 top-0 pr-4 md:pr-8 pl-16 md:pl-36 z-5 opacity-0 focus-visible:opacity-100 hover:opacity-100 transition-all duration-300 bg-linear-to-l from-black/25 to-transparent rounded-xl"
            aria-label="Next slide"
            onClick={() => {
              const newIndex =
                highlightedIndex === data.length - 1 ? 0 : highlightedIndex + 1;
              scrollToHighlighted(newIndex);
            }}
            style={{ height: highlightedPictureHeight }}
          >
            <FontAwesomeIcon
              aria-hidden="true"
              icon={faChevronRight}
              className="text-2xl text-white"
              style={{ filter: 'drop-shadow(4px 4px 8px rgba(0, 0, 0, 0.8))' }}
            />
          </button>
          <div
            id="highlighted-slider"
            className="overflow-y-hidden overflow-x-hidden flex items-start transition-all duration-300 gap-2 snap-x"
          >
            <ModalListContext value={HIGHLIGHTED_LIST}>
              {data.map((highlightedPicture: PictureRow, index: number) => {
                const fullHighlightedPicture = data[index];
                return (
                  <div
                    id={`highlighted-picture-${index}`}
                    key={`highlighted-picture-${index}`}
                    className="shrink-0 w-full snap-center"
                  >
                    <BlockElement>
                      <PictureLink
                        href={`/picture/${highlightedPicture.id}`}
                        tabIndex={index === highlightedIndex ? 0 : -1}
                        ref={(el) => {
                          highlightedPictureLinkRefs.current[index] = el;
                        }}
                        className="block aspect-video"
                      >
                        <PictureDisplay
                          priority={true}
                          image={highlightedPicture.image}
                          alt={
                            fullHighlightedPicture
                              ? getPictureTitle(
                                  {
                                    ...fullHighlightedPicture,
                                    username:
                                      fullHighlightedPicture.userUsername,
                                  },
                                  { seo: true },
                                )
                              : 'Loading'
                          }
                          aspectRatio={'16/9'}
                          storageVersion={fullHighlightedPicture.storageVersion}
                          size="full"
                          previewHash={highlightedPicture.previewHash}
                        />
                      </PictureLink>
                      {fullHighlightedPicture ? (
                        <div className="p-4">
                          {fullHighlightedPicture.description ? (
                            <SanitizeContent
                              data={`&ldquo;${fullHighlightedPicture.description as string}&rdquo;`}
                              className="text-md line-clamp-1 [&>p]:inline *:inline"
                            />
                          ) : (
                            <div className="text-md line-clamp-1 w-full">
                              {(() => {
                                if (!hasTitleData(fullHighlightedPicture))
                                  return 'No Title Available';
                                const template = getPictureTitleTemplate(
                                  fullHighlightedPicture,
                                );
                                const location =
                                  fullHighlightedPicture.locationAirportIcao ||
                                  fullHighlightedPicture.locationString;
                                // Split into segments (rather than using the plain
                                // getPictureTitle() string) since aircraft, location,
                                // flight sim are expected to become individual links.
                                const segments = template
                                  .split(/(\{aircraft\}|\{location\})/)
                                  .map((segment, i) => {
                                    if (segment === '{aircraft}') {
                                      return fullHighlightedPicture.aircraftName ? (
                                        <span key={i}>
                                          {fullHighlightedPicture.aircraftName}
                                        </span>
                                      ) : null;
                                    }
                                    if (segment === '{location}') {
                                      return location ? (
                                        <span key={i}>{location}</span>
                                      ) : null;
                                    }
                                    return <span key={i}>{segment}</span>;
                                  });
                                return (
                                  <>
                                    {segments}
                                    {fullHighlightedPicture.flightsimName && (
                                      <>
                                        {' '}
                                        - {fullHighlightedPicture.flightsimName}
                                      </>
                                    )}
                                  </>
                                );
                              })()}
                            </div>
                          )}
                          <Link
                            href={`/member/${fullHighlightedPicture.userUsername}`}
                            className="inline-flex gap-2 mt-3"
                            tabIndex={index === highlightedIndex ? 0 : -1}
                          >
                            <div className="relative size-6 rounded-full">
                              <Image
                                {...generatePfpWithPreview(
                                  fullHighlightedPicture.userPfp,
                                  fullHighlightedPicture.userPfpPreviewHash,
                                  fullHighlightedPicture.userPfpStorageVersion,
                                  'small',
                                )}
                                fill
                                alt={
                                  fullHighlightedPicture.userUsername +
                                  ' profile picture'
                                }
                                quality={100}
                                className="rounded-full"
                              />
                            </div>
                            <span>{fullHighlightedPicture.userUsername}</span>
                          </Link>
                        </div>
                      ) : (
                        <div className="p-4 flex flex-col gap-2">
                          <SkeletonElement className="h-5 max-w-full w-36" />
                          <SkeletonElement className="h-4 max-w-full w-56" />
                        </div>
                      )}
                    </BlockElement>
                  </div>
                );
              })}
            </ModalListContext>
          </div>
        </div>
      </div>
      <div className="flex justify-center mt-2">
        <PaginationDots
          total={data.length}
          activeIndex={highlightedIndex}
          onDotClick={(index) => {
            scrollToHighlighted(index);
          }}
        />
      </div>
    </>
  );
};

export const HighlightedSliderSkeleton = () => {
  return (
    <>
      <BlockElement className="w-full mb-8">
        <SkeletonElement className="w-full aspect-video rounded-[11px]" />
        <div className="p-4">
          <SkeletonElement className="h-4.5 my-0.5 max-w-full w-36" />
          <div className="inline-flex gap-2 mt-3 items-center">
            <SkeletonElement className="size-6 max-w-full rounded-full" />
            <SkeletonElement className="h-4 max-w-full w-32" />
          </div>
        </div>
      </BlockElement>
    </>
  );
};
