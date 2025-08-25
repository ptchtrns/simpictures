import { Dispatch, SetStateAction, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faAngleLeft,
  faAngleRight,
  faPlane,
} from "@fortawesome/free-solid-svg-icons";
import Image from "next/image";
import { displayDate } from "@/lib/displayDate";
import Modal from "../../components/Modal";
import { IvaoEvent } from "../../types/data/ivaoEvent";
import Markdown from "react-markdown";
import { CustomMDComponents } from "../CustomMDXComponents";
import { StyledButtonLink } from "../../components/styledComponents/StyledButton";

const IvaoSlider = ({
  events,
  page,
  setPage,
  loading,
  setLoading,
}: {
  events: IvaoEvent[];
  page: number;
  setPage: Dispatch<SetStateAction<number>>;
  loading: boolean;
  setLoading: Dispatch<SetStateAction<boolean>>;
}) => {
  const step = 4;
  const [eventInfoModal, setEventInfoModal] = useState(false);
  const [chosenEvent, setChosenEvent] = useState<IvaoEvent | null>(null);

  const handlePageChange = (newPage: number) => {
    setLoading(true);
    setPage(newPage);
    setTimeout(() => {
      setLoading(false);
    }, 50); // Adjust the timeout duration as needed
  };

  return (
    <div className="block-element with-border with-rounded">
      <div className="m-4">
        <div className="w-full flex flex-row justify-between items-center my-4">
          <h4 className="font-bold">IVAO Events</h4>
          <div className="flex flex-row">
            <button
              onClick={() => handlePageChange(Math.max(page - 1, 0))}
              disabled={page === 0}
              className="disabled:text-color-secondary pr-4 py-2 -my-2 pl-2 -ml-2"
            >
              <FontAwesomeIcon icon={faAngleLeft} />
            </button>
            <span className="text-color-secondary select-none">
              {page + 1} out of {Math.ceil(events.length / step)}
            </span>
            <button
              onClick={() =>
                handlePageChange(
                  Math.min(page + 1, Math.ceil(events.length / step) - 1),
                )
              }
              disabled={page >= Math.ceil(events.length / step) - 1}
              className="disabled:text-color-secondary pl-4 py-2 -my-2 pr-2 -mr-2"
            >
              <FontAwesomeIcon icon={faAngleRight} />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Modal
            isOpen={eventInfoModal}
            setIsOpen={setEventInfoModal}
            withCloseButton
          >
            {chosenEvent && (
              <div className="pt-10">
                <div
                  className="with-rounded w-full mb-2 relative overflow-hidden background-color-secondary"
                  style={{ aspectRatio: "16/9" }}
                >
                  <Image
                    src={chosenEvent.imageUrl}
                    alt={chosenEvent.title}
                    fill
                    unoptimized
                  />
                </div>
                <h4 className="font-bold mt-6 text-xl">{chosenEvent.title}</h4>
                <p className="text-color-secondary mt-2">
                  {displayDate(new Date(chosenEvent.startDate), true, true)} -{" "}
                  {`${new Date(chosenEvent.endDate)
                    .getUTCHours()
                    .toString()
                    .padStart(2, "0")}${new Date(chosenEvent.endDate)
                    .getUTCMinutes()
                    .toString()
                    .padStart(2, "0")}Z`}
                </p>
                <div className="mt-2">
                  {chosenEvent.routes &&
                    [...new Set(chosenEvent.airports)].map((airport) => (
                      <div
                        className="inline-block px-2.5 py-0.5 btn-blue rounded-full !font-normal mr-1 mb-1 text-sm"
                        key={"ivao-event-popup-airport-" + airport}
                      >
                        {airport}
                      </div>
                    ))}
                </div>
                <div>
                  <Markdown components={CustomMDComponents}>
                    {chosenEvent.description}
                  </Markdown>
                </div>
                <div>
                  <StyledButtonLink
                    icon={faPlane}
                    text="More info"
                    href={chosenEvent.infoUrl}
                    isExternal
                    btnClassName="btn-green"
                    className="inline-block text-white"
                  />
                </div>
              </div>
            )}
          </Modal>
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
            : events
                .slice(page * step, (page + 1) * step)
                .map((networkEvent: IvaoEvent, index: number) => (
                  <button
                    key={"ivao-event-" + index}
                    onClick={() => {
                      setEventInfoModal(true);
                      setChosenEvent(networkEvent);
                    }}
                    className="flex flex-col items-start gap-1 text-left"
                  >
                    <div
                      className="with-rounded w-full mb-2 relative overflow-hidden background-color-secondary"
                      style={{ aspectRatio: "16/9" }}
                    >
                      <Image
                        key={"ivao-event-image-" + index}
                        src={networkEvent.imageUrl}
                        alt={networkEvent.title}
                        fill
                        unoptimized
                      />
                    </div>
                    <h4 className="font-bold">{networkEvent.title}</h4>
                    <p className="text-color-secondary">
                      {displayDate(
                        new Date(networkEvent.startDate),
                        true,
                        true,
                      )}{" "}
                      -{" "}
                      {`${new Date(networkEvent.endDate)
                        .getUTCHours()
                        .toString()
                        .padStart(2, "0")}${new Date(networkEvent.endDate)
                        .getUTCMinutes()
                        .toString()
                        .padStart(2, "0")}Z`}
                    </p>
                    <div>
                      {/* Airports with removed duplicates */}
                      {networkEvent.routes &&
                        [...new Set(networkEvent.airports)].map((airport) => (
                          <div
                            className="inline-block px-2.5 py-0.5 btn-blue rounded-full !font-normal mr-1 mb-1 text-sm"
                            key={"ivao-event-" + index + "-airport-" + airport}
                          >
                            {airport}
                          </div>
                        ))}
                    </div>
                  </button>
                ))}
        </div>
      </div>
    </div>
  );
};

export default IvaoSlider;
