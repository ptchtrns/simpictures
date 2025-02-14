import { useEffect, useRef, useState } from "react";
import { PictureListItem } from "./components/picture/ListPictures";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronLeft, faChevronRight } from "@fortawesome/free-solid-svg-icons";
import axios from "axios";
import Link from "next/link";
import ImageDisplay from "./components/picture/ImageDisplay";

const HighlightedSlider = () => {
  const [highlightedPictures, setHighlightedPictures] = useState<
    PictureListItem[]
  >([]);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [highlightedHeight, setHighlightedHeight] = useState<number | "auto">(
    "auto",
  );
  const highlightedRefs = useRef<(HTMLAnchorElement | null)[]>([]);

  const scrollToHighlighted = (index: number) => {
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
  };

  useEffect(() => {
    if (highlightedRefs.current[highlightedIndex])
      setHighlightedHeight(
        highlightedRefs.current[highlightedIndex]!.offsetHeight,
      );
  }, [highlightedIndex]);

  useEffect(() => {
    const fetchHighlighted = async () => {
      const newHighlightedPictures = await axios.get(
        "/api/v1/pictures?highlighted=true&limit=5",
      );
      setHighlightedPictures(newHighlightedPictures.data);
    };

    fetchHighlighted();
  }, []);
  return (
    <>
      <div className={`relative`}>
        <button
          className="absolute left-0 top-0 bottom-0 pl-4 pr-24 z-[5] opacity-0 hover:opacity-100 transition-all duration-300 bg-gradient-to-r from-black/20 to-transparent"
          onClick={() => {
            const newIndex = Math.max(highlightedIndex - 1, 0);
            setHighlightedIndex(newIndex);
            scrollToHighlighted(newIndex);
          }}
        >
          <FontAwesomeIcon icon={faChevronLeft} />
        </button>
        <div
          id="highlighted-slider"
          className="overflow-y-hidden overflow-x-hidden flex items-start transition-all duration-300"
          style={{ height: highlightedHeight }}
        >
          {highlightedPictures.map(
            (highlightedPicture: PictureListItem, index: number) => (
              <Link
                href={`${process.env.NEXT_PUBLIC_BASE_URL}/picture/${highlightedPicture.id}`}
                id={`highlighted-picture-${index}`}
                ref={(el) => {
                  highlightedRefs.current[index] = el;
                }}
                key={`highlighted-picture-${index}`}
                className="flex-shrink-0 w-full"
              >
                <div className="block-element with-border with-rounded">
                  <ImageDisplay
                    priority={true}
                    image={highlightedPicture.image}
                    alt={"asd"}
                    aspectRatio={highlightedPicture.aspect_ratio}
                    previewHash={highlightedPicture.preview_hash}
                  />
                  <div className="p-4">
                    <p>Test</p>
                  </div>
                </div>
              </Link>
            ),
          )}
        </div>
        <button
          className="absolute right-0 top-0 bottom-0 pr-4 pl-24 z-[5] opacity-0 hover:opacity-100 transition-all duration-300 bg-gradient-to-l from-black/20 to-transparent"
          onClick={() => {
            const newIndex = Math.min(
              highlightedIndex + 1,
              highlightedPictures.length - 1,
            );
            setHighlightedIndex(newIndex);
            scrollToHighlighted(newIndex);
          }}
        >
          <FontAwesomeIcon icon={faChevronRight} />
        </button>
      </div>
      <div className="flex justify-center mt-4">
        {highlightedPictures.map((_, index) => (
          <button
            key={`dot-${index}`}
            className={`size-2 mx-0.5 rounded-full ${
              index === highlightedIndex
                ? "bg-bmain"
                : "border border-bw0 dark:border-bw4"
            }`}
            onClick={() => {
              setHighlightedIndex(index);
              scrollToHighlighted(index);
            }}
          />
        ))}
      </div>
    </>
  );
}

export default HighlightedSlider;