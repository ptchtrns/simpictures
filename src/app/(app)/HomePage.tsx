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
import { Tab, Tabs } from "../components/Tabs";
import axios from "axios";
import { VatsimEvent } from "../types/data/vatsimEvent";
import { IvaoEvent } from "../types/data/ivaoEvent";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faChevronLeft,
  faChevronRight,
} from "@fortawesome/free-solid-svg-icons";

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
  const highlightedRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [listOption, setListOption] = useState<"newest" | "highlighted">(
    "newest",
  );
  const [listStyle, setListStyle] = useState<"list" | "masonry">("masonry");
  const [networkChosen, setNetworkChonsen] = useState<"vatsim" | "ivao">(
    "vatsim",
  );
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
              <div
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
              </div>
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
      <h2>Airports</h2>
      <Tabs gap={6}>
        <Tab>Worst weather</Tab>
        <Tab>VATSIM</Tab>
        <Tab>IVAO</Tab>
        <Tab>Infinite Flight</Tab>
      </Tabs>
      <div className="block-element with-border with-rounded p-4"></div>
      <Tabs gap={6}>
        <Tab
          active={networkChosen === "vatsim"}
          onClick={() => setNetworkChonsen("vatsim")}
        >
          VATSIM
        </Tab>
        <Tab
          active={networkChosen === "ivao"}
          onClick={() => setNetworkChonsen("ivao")}
        >
          IVAO
        </Tab>
      </Tabs>
      <div className="block-element with-border with-rounded p-4">
        {networkChosen === "vatsim" &&
          vatsimEvents.map((networkEvent: VatsimEvent, index: number) => (
            <div key={"vatsim-event-" + index}>{networkEvent.link}</div>
          ))}
        {networkChosen === "ivao" &&
          ivaoEvents.map((networkEvent: IvaoEvent, index: number) => (
            <div key={"ivao-event-" + index}>{networkEvent.infoUrl}</div>
          ))}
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
