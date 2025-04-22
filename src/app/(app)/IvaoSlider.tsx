import { useEffect, useState } from "react";
import axios from "axios";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faAngleLeft, faAngleRight } from "@fortawesome/free-solid-svg-icons";
import Image from "next/image";
import Link from "next/link";
import { displayDate } from "@/lib/displayDate";
import Modal from "../components/Modal";
import { IvaoEvent } from "../types/data/ivaoEvent";

const IvaoSlider = () => {
  const step = 4;
  const [ivaoEvents, setIvaoEvents] = useState<IvaoEvent[]>([]);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [eventInfoModal, setEventInfoModal] = useState(false);

  useEffect(() => {
    const fetchIvaoEvents = async () => {
      try {
        const response = await axios.get("/api/v1/integrations/events/ivao");
        setIvaoEvents(response.data);
      } catch (error) {
        console.error("Failed to fetch IVAO events:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchIvaoEvents();
  }, []);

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
              {page + 1} out of {Math.ceil(ivaoEvents.length / step)}
            </span>
            <button
              onClick={() =>
                handlePageChange(
                  Math.min(page + 1, Math.ceil(ivaoEvents.length / step) - 1),
                )
              }
              disabled={page >= Math.ceil(ivaoEvents.length / step) - 1}
              className="disabled:text-color-secondary pl-4 py-2 -my-2 pr-2 -mr-2"
            >
              <FontAwesomeIcon icon={faAngleRight} />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Modal isOpen={eventInfoModal} setIsOpen={setEventInfoModal}>
            Test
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
                        key={"ivao-event-image-" + index}
                        src={networkEvent.imageUrl}
                        alt={networkEvent.title}
                        fill
                        quality={20}
                        unoptimized
                      />
                    </div>
                    <h4 className="font-bold">{networkEvent.title}</h4>
                    <p className="text-color-secondary">
                      {displayDate(new Date(networkEvent.startDate), true)} -{" "}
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
                          <Link
                            href="#"
                            className="inline-block px-2.5 py-0.5 btn-blue rounded-full !font-normal mr-1 mb-1 text-sm"
                            key={"ivao-event-" + index + "-airport-" + airport}
                          >
                            {airport}
                          </Link>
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
