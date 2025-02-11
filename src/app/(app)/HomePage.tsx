"use client";

import ListPictures, {
  PictureListItem,
} from "./components/picture/ListPictures";
import {
  createContext,
  Dispatch,
  SetStateAction,
  useEffect,
  useRef,
  useState,
} from "react";
import HomeTabs from "./HomeTabs";
import ImageDisplay from "./components/picture/ImageDisplay";
import { Tab, TabFiller, Tabs } from "../components/Tabs";
import axios from "axios";
import { VatsimEvent } from "../types/data/vatsimEvent";
import { IvaoEvent } from "../types/data/ivaoEvent";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faAngleLeft,
  faAngleRight,
  faChevronLeft,
  faChevronRight,
} from "@fortawesome/free-solid-svg-icons";
import Image from "next/image";
import Link from "next/link";
import Markdown from 'marked-react'
import { displayDate } from "@/lib/displayDate";

export const HomeTabsContext = createContext<{
  listOption: "newest" | "highlighted";
  setListOption: Dispatch<SetStateAction<"newest" | "highlighted">>;
  listStyle: "list" | "masonry";
  setListStyle: Dispatch<SetStateAction<"list" | "masonry">>;
  triggerResetFetch: () => void;
}>({
  listStyle: "masonry",
  setListStyle: () => {},
  listOption: "newest",
  setListOption: () => {},
  triggerResetFetch: () => {},
});

const HomePage = () => {
  const [highlightedPictures, setHighlightedPictures] = useState<
    PictureListItem[]
  >([]);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [highlightedHeight, setHighlightedHeight] = useState<number | "auto">(
    "auto",
  );
  const highlightedRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [listOption, setListOption] = useState<"newest" | "highlighted">(
    "newest",
  );
  const [listStyle, setListStyle] = useState<"list" | "masonry">("masonry");
  const [networkChosen, setNetworkChonsen] = useState<"vatsim" | "ivao">(
    "vatsim",
  );
  const step = 3;
  const [page, setPage] = useState(0);
  const [vatsimEvents, setVatsimEvents] = useState<VatsimEvent[]>([]);
  const [ivaoEvents, setIvaoEvents] = useState<IvaoEvent[]>([]);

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

    const fetchEvents = async () => {
      const newVatsimEvents = await axios.get("/api/v1/events/vatsim");
      setVatsimEvents(newVatsimEvents.data);
      const newIvaoEvents = await axios.get("/api/v1/events/ivao");
      setIvaoEvents(newIvaoEvents.data);
    };

    fetchHighlighted();
    fetchEvents();
  }, []);

  const resetFetchRef = useRef<() => void>(() => {});

  const handleResetFetch = (resetFetch: () => void) => {
    resetFetchRef.current = resetFetch;
  };

  const triggerResetFetch = () => {
    if (resetFetchRef.current) {
      resetFetchRef.current();
    }
  };

  return (
    <div>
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
              <Link href={`${process.env.NEXT_PUBLIC_BASE_URL}/picture/${highlightedPicture.id}`}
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
      <Tabs gap={6} className="mb-4 pt-2">
        <Tab
          active={networkChosen === "vatsim"}
          onClick={() => setNetworkChonsen("vatsim")}
        >
          VATSIM activity
        </Tab>
        <Tab
          active={networkChosen === "ivao"}
          onClick={() => setNetworkChonsen("ivao")}
        >
          IVAO activity
        </Tab>
        <Tab>
          Challenging weather
        </Tab>
      </Tabs>
      <div className="block-element with-border with-rounded">
        <div className="m-4">
          <h3 className="mb-2">Popular Airports</h3>
          <h3 className="mb-2">Active ATC</h3>
          <h3 className="mb-2">Events</h3>
          <div className="grid grid-cols-3 gap-6">
          {networkChosen === "vatsim" &&
            vatsimEvents.slice(page * step, (page + 1) * step).map((networkEvent: VatsimEvent, index: number) => (
              <button key={"vatsim-event-" + index} onClick={() => alert("hi")} className="flex flex-col items-start gap-.5">
                <Image src={networkEvent.banner} alt={networkEvent.name} width={300} height={300} unoptimized className="with-rounded w-full mb-2" />
                <h4 className="font-bold">{networkEvent.name}</h4>
                <p className="text-color-secondary">{displayDate(new Date(networkEvent.start_time), true)} - {displayDate(new Date(networkEvent.end_time), true)}</p>
                {/* <Markdown>{networkEvent.description}</Markdown> save this for dropdown later */}
              </button>
            ))}
          {networkChosen === "ivao" &&
            ivaoEvents.slice(page * step, (page + 1) * step).map((networkEvent: IvaoEvent, index: number) => (
              <div key={"ivao-event-" + index}>{networkEvent.infoUrl}</div>
            ))}
          </div>
        </div>
      </div>
      <HomeTabsContext.Provider
        value={{
          listOption,
          setListOption,
          listStyle,
          setListStyle,
          triggerResetFetch,
        }}
      >
        <HomeTabs />
        <ListPictures
          filter={JSON.stringify({ is_published: true })}
          listStyle={listStyle}
          setListStyle={setListStyle}
          highlighted={listOption === "highlighted"}
          onResetFetch={handleResetFetch}
        />
      </HomeTabsContext.Provider>
    </div>
  );
};

export default HomePage;
