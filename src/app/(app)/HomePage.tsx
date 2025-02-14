"use client";

import ListPictures from "./components/picture/ListPictures";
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
import { Tab, Tabs } from "../components/Tabs";
import axios from "axios";
import { VatsimEvent } from "../types/data/vatsimEvent";
import { IvaoEvent } from "../types/data/ivaoEvent";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faAngleLeft, faAngleRight } from "@fortawesome/free-solid-svg-icons";
import Image from "next/image";
import Link from "next/link";
import { displayDate } from "@/lib/displayDate";
import Modal from "../components/Modal";
import HighlightedSlider from "./HighlightedSlider";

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

  useEffect(() => {
    const fetchEvents = async () => {
      const newVatsimEvents = await axios.get("/api/v1/events/vatsim");
      setVatsimEvents(newVatsimEvents.data);
      const newIvaoEvents = await axios.get("/api/v1/events/ivao");
      setIvaoEvents(newIvaoEvents.data);

      setLoading(false);
    };

    fetchEvents();
  }, []);

  useEffect(() => {
    setPage(0);
  }, [networkChosen]);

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
      <Tabs gap={6} className="mb-4">
        <Tab active={true}>Highlighted</Tab>
      </Tabs>
      <HighlightedSlider />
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
