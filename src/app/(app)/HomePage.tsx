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
  Fragment,
} from "react";
import HomeTabs from "./HomeTabs";
import ImageDisplay from "./components/picture/ImageDisplay";
import { Tab, Tabs } from "../components/Tabs";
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
import { displayDate } from "@/lib/displayDate";
import Modal from "../components/Modal";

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
  const step = 4;
  const [page, setPage] = useState(0);
  const [vatsimEvents, setVatsimEvents] = useState<VatsimEvent[]>([]);
  const [ivaoEvents, setIvaoEvents] = useState<IvaoEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [eventInfoModal, setEventInfoModal] = useState(false);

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

      setLoading(false);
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

  const handlePageChange = (newPage: number) => {
    setLoading(true);
    setPage(newPage);
    setTimeout(() => {
      setLoading(false);
    }, 50); // Adjust the timeout duration as needed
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
      <div className="mt-4">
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
          <Tab>Challenging weather</Tab>
        </Tabs>
        <div className="block-element with-border with-rounded">
          <div className="m-4">
            <h4 className="font-bold">Airports</h4>
            <Tabs gap={4} className="">
              <Tab active={true}>Busy</Tab>
              <Tab>Quiet</Tab>
            </Tabs>
            <div className="w-full flex flex-row justify-between items-center my-4">
              <h4 className="font-bold">Events</h4>
              <div className="flex flex-row gap-4">
                <button
                  onClick={() => handlePageChange(Math.max(page - 1, 0))}
                  disabled={page === 0}
                  className="disabled:text-color-secondary"
                >
                  <FontAwesomeIcon icon={faAngleLeft} />
                </button>
                <span>
                  {page + 1} /{" "}
                  {Math.ceil(
                    (networkChosen === "vatsim"
                      ? vatsimEvents.length
                      : ivaoEvents.length) / step,
                  )}
                </span>
                <button
                  onClick={() =>
                    handlePageChange(
                      Math.min(
                        page + 1,
                        Math.ceil(
                          (networkChosen === "vatsim"
                            ? vatsimEvents.length
                            : ivaoEvents.length) / step,
                        ) - 1,
                      ),
                    )
                  }
                  disabled={
                    page >=
                    Math.ceil(
                      (networkChosen === "vatsim"
                        ? vatsimEvents.length
                        : ivaoEvents.length) / step,
                    ) -
                      1
                  }
                  className="disabled:text-color-secondary"
                >
                  <FontAwesomeIcon icon={faAngleRight} />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Modal isOpen={eventInfoModal} setIsOpen={setEventInfoModal}>
                Test
              </Modal>
              {networkChosen === "vatsim" && (
                <>
                  {loading
                    ? Array.from({ length: step }).map((_, index) => (
                        <div
                          key={index}
                          className="flex flex-col items-start gap-1 text-left"
                        >
                          <div
                            className="with-rounded w-full mb-2 background-color-secondary animate-pulse"
                            style={{ aspectRatio: "16/9" }}
                          ></div>
                          <div className="with-rounded font-bold background-color-secondary h-6 w-3/4 animate-pulse"></div>
                          <div className="with-rounded text-color-secondary background-color-secondary h-4 w-1/2 animate-pulse"></div>
                        </div>
                      ))
                    : vatsimEvents
                        .slice(page * step, (page + 1) * step)
                        .map((networkEvent: VatsimEvent, index: number) => (
                          <button
                            key={"vatsim-event-" + index}
                            onClick={() => {
                              setEventInfoModal(true);
                            }}
                            className="flex flex-col items-start gap-1 text-left"
                          >
                            <div
                              className="with-rounded w-full mb-2 relative overflow-hidden background-color-secondary"
                              style={{ aspectRatio: "16/9" }}
                            >
                              <Image
                                key={"vatsim-event-image-" + index}
                                src={networkEvent.banner}
                                alt={networkEvent.name}
                                fill
                                quality={20}
                              />
                            </div>
                            <h4 className="font-bold">{networkEvent.name}</h4>
                            <p className="text-color-secondary">
                              {displayDate(
                                new Date(networkEvent.start_time),
                                true,
                              )}{" "}
                              -{" "}
                              {`${new Date(networkEvent.end_time).getUTCHours().toString().padStart(2, "0")}${new Date(networkEvent.end_time).getUTCMinutes().toString().padStart(2, "0")}Z`}
                            </p>
                            {/* <Markdown>{networkEvent.description}</Markdown> save this for dropdown later */}
                            <div>
                              {networkEvent.airports.map((airport) => (
                                <Link
                                  href="#"
                                  className="inline-block px-2.5 py-0.5 btn-blue rounded-full !font-normal mr-1 mb-1 text-sm"
                                  key={
                                    "vatsim-event-" +
                                    index +
                                    "-airport-" +
                                    airport.icao
                                  }
                                >
                                  {airport.icao}
                                </Link>
                              ))}
                            </div>
                          </button>
                        ))}
                </>
              )}
              {networkChosen === "ivao" && (
                <>
                  {loading
                    ? Array.from({ length: step }).map((_, index) => (
                        <div
                          key={index}
                          className="flex flex-col items-start gap-1 text-left"
                        >
                          <div
                            className="with-rounded w-full mb-2 background-color-secondary animate-pulse"
                            style={{ aspectRatio: "16/9" }}
                          ></div>
                          <div className="with-rounded font-bold background-color-secondary h-6 w-3/4 animate-pulse"></div>
                          <div className="with-rounded text-color-secondary background-color-secondary h-4 w-1/2 animate-pulse"></div>
                        </div>
                      ))
                    : ivaoEvents
                        .slice(page * step, (page + 1) * step)
                        .map((networkEvent: IvaoEvent, index: number) => (
                          <button
                            key={"ivao-event-" + index}
                            onClick={() => {
                              setEventInfoModal(true);
                            }}
                            className="flex flex-col items-start gap-1 text-left"
                          >
                            <div
                              className="with-rounded w-full mb-2 relative overflow-hidden background-color-secondary"
                              style={{ aspectRatio: "16/9" }}
                            >
                              <Image
                                key={"vatsim-event-image-" + index}
                                src={networkEvent.imageUrl}
                                alt={networkEvent.title}
                                fill
                                quality={20}
                                unoptimized
                              />
                            </div>
                            <h4 className="font-bold">{networkEvent.title}</h4>
                            <p className="text-color-secondary">
                              {displayDate(
                                new Date(networkEvent.startDate),
                                true,
                              )}{" "}
                              -{" "}
                              {`${new Date(networkEvent.endDate).getUTCHours().toString().padStart(2, "0")}${new Date(networkEvent.endDate).getUTCMinutes().toString().padStart(2, "0")}Z`}
                            </p>
                            {/* <Markdown>{networkEvent.description}</Markdown> save this for dropdown later */}
                            <div>
                              {networkEvent.routes &&
                                networkEvent.airports.map((airport) => (
                                  <Fragment
                                    key={
                                      "ivao-event-departure-" +
                                      index +
                                      "-airport-" +
                                      airport
                                    }
                                  >
                                    <Link
                                      href="#"
                                      className="inline-block px-2.5 py-0.5 btn-blue rounded-full !font-normal mr-1 mb-1 text-sm"
                                    >
                                      {airport}
                                    </Link>
                                    <Link
                                      href="#"
                                      className="inline-block px-2.5 py-0.5 btn-blue rounded-full !font-normal mr-1 mb-1 text-sm"
                                    >
                                      {airport}
                                    </Link>
                                  </Fragment>
                                ))}
                            </div>
                          </button>
                        ))}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="mt-4">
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
    </div>
  );
};

export default HomePage;
