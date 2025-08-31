"use client";

import ImageDisplay from "./ImageDisplay";
import Image from "next/image";
import Link from "next/link";
import {
  ChangeEvent,
  FocusEvent,
  useActionState,
  useEffect,
  useState,
} from "react";
import clsx from "clsx";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faLocationDot,
  faEarthAmericas,
  faDisplay,
  faPlane,
  faWalkieTalkie,
  faPuzzlePiece,
  faCopyright,
  faXmark,
  faPlaneDeparture,
  faPlaneArrival,
  faBuilding,
  faClock,
  faHashtag,
  faCheck,
  faComment,
  faNoteSticky,
  faShare,
  faCopy,
} from "@fortawesome/free-solid-svg-icons";

import PictureSkeleton from "./PictureSkeleton";

import { blurHashToDataURL } from "@/lib/pixelsToBase64";
import locationPrefixConverter from "@/lib/locationPrefixConverter";
import StyledReactSelect from "@/app/components/styledComponents/StyledReactSelect";
import locationPrefixOptionsArray from "@/lib/locationPrefixOptionsArray";
import StyledInput from "@/app/components/styledComponents/StyledInput";
import StyledReactAsyncSelect from "@/app/components/styledComponents/StyledReactAsyncSelect";
import StyledTextarea from "@/app/components/styledComponents/StyledTextarea";
import { StyledButton } from "@/app/components/styledComponents/StyledButton";
import submission from "@/app/actions/moderation/submission";
import { SubmissionData } from "@/app/types/forms/upload";
import { pgFullUnpublishedPicture } from "@/app/types/data/pgPicture";
import { pfpWithPreview } from "@/lib/profileImages";
import { displayDate } from "@/lib/displayDate";
import { RoundedButton } from "@/app/components/styledComponents/RoundedButton";
import WarningBlock from "@/app/components/WarningBlock";
import axios from "axios";
import handleSubmit from "@/lib/submitWrapper";
import Checkbox from "@/app/components/styledComponents/Checkbox";
import StyledSelect from "@/app/components/styledComponents/StyledSelect";
import FormMessage from "@/app/components/FormMessage";
import ImageFullscreen from "./ImageFullscreen";
import { useInViewAnimation } from "@/lib/useInViewAnimation";
import Modal from "@/app/components/Modal";
import ShareLinkComponent from "@/app/components/ShareLinkComponent";

/**
 * Submission picture component is used on the submissions page, where screeners review pictures as submissions
 *
 * @param param0
 * @returns
 */

const initialState: SubmissionData = {
  aircraft: "",
  aircraftReg: "",
  airline: "",
  departure: "",
  arrival: "",
  flightNumber: "",
  callsign: "",
  flightTime: "",
  locationPrefix: "",
  locationAirport: "",
  locationString: "",
  addons: "",
  description: "",
  submissionNotes: "",
  submissionMessage: "",
  message: "",
};

export default function SubmissionPictureView({
  id,
  initialAnimation = "slideInUp",
}: {
  id: number;
  initialAnimation?: "slideInUp" | "fadeIn" | "none";
}) {
  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<pgFullUnpublishedPicture | null>(null);
  const [previewHash, setPreviewHash] = useState<string>("");

  const [state, formAction] = useActionState<SubmissionData, FormData>(
    submission,
    initialState,
  );

  const [fullscreen, setFullscreen] = useState(false);

  const [flightsim, setFlightsim] = useState("");
  const [aircraft, setAircraft] = useState("");
  const [aircraftLabel, setAircraftLabel] = useState("");
  const [airline, setAirline] = useState("");
  const [airlineLabel, setAirlineLabel] = useState("");
  const [departure, setDeparture] = useState("");
  const [departureLabel, setDepartureLabel] = useState("");
  const [arrival, setArrival] = useState("");
  const [arrivalLabel, setArrivalLabel] = useState("");
  const [registration, setRegistration] = useState<string>("");
  const [locationType, setLocationType] = useState<string>("");
  const [locationAirport, setLocationAirport] = useState<string>("");
  const [locationAirportLabel, setLocationAirportLabel] = useState<string>("");
  const [locationString, setLocationString] = useState<string>("");
  const [flightNumber, setFlightNumber] = useState<string>("");
  const [callsign, setCallsign] = useState<string>("");
  const [flightTime, setFlightTime] = useState<string>("");
  const [attributionModal, setAttributionModal] = useState<boolean>(false);
  const [addonsValue, setAddonsValue] = useState<
    {
      readonly label: string;
      readonly value: string;
    }[]
  >([]);
  const [addAddonValue, setAddAddonValue] = useState<{
    readonly label: string;
    readonly value: string;
  } | null>(null);
  const [airlineInfo, setAirlineInfo] = useState<null | {
    name: string;
    iata: string;
    icao: string;
    callsign: string;
  }>(null);
  const [actionValue, setActionValue] = useState<"edit" | "reject" | "accept">(
    "edit",
  );
  const [submissionMessage, setSubmissionMessage] = useState<string>("");
  const { ref: inViewRef, isVisible: inViewVisible } =
    useInViewAnimation<HTMLDivElement>();

  useEffect(() => {
    const fetch = async () => {
      /* const dataFetch: pgFullUnpublishedPicture = JSON.parse(await getFullUnpublishedPictureData(id)) */
      const dataFetch: pgFullUnpublishedPicture = (
        await axios.get("/api/v1/unpublished-picture", {
          params: {
            id,
          },
        })
      ).data;

      const previewHash = dataFetch.preview_hash;
      const dataURL = previewHash ? blurHashToDataURL(previewHash) : undefined;

      if (dataURL !== undefined) {
        setPreviewHash(dataURL);
      } else {
        setPreviewHash("");
      }
      setData(dataFetch);
      setLoading(false);
    };
    try {
      fetch();
    } catch (e) {
      console.log("Screenshot data fetching problem: " + e);
    }
  }, [id]);

  useEffect(() => {
    if (!data) return;

    const fetchAirlineInfo = async () => {
      if (!data.airline_id) return;
      axios
        .get(`/api/v1/data/airline/${data.airline_id}`)
        .then((response) => {
          const airline = response.data;
          setAirlineInfo(airline);
        });
    };

    setFlightsim(data.flightsim_id.toString());

    setLocationType(data.location_prefix);

    if (
      data.location_prefix !== "cruise" &&
      data.location_airport_name &&
      data.location_airport_id &&
      data.location_airport_icao
    ) {
      setLocationAirport(data.location_airport_id.toString());
      setLocationAirportLabel(
        data.location_airport_icao + " - " + data.location_airport_name,
      );
    } else if (data.location_string) setLocationString(data.location_string);

    if (data.departure_airport_icao && data.departure_airport_id) {
      setDeparture(data.departure_airport_id.toString());
      setDepartureLabel(
        data.departure_airport_icao + " - " + data.departure_airport_name,
      );
    }

    if (data.arrival_airport_icao && data.arrival_airport_id) {
      setArrival(data.arrival_airport_id.toString());
      setArrivalLabel(
        data.arrival_airport_icao + " - " + data.arrival_airport_name,
      );
    }

    if (data.aircraft_id) {
      setAircraft(data.aircraft_id.toString());
      setAircraftLabel(data.aircraft_name);
    }

    if (data.airline_id) {
      setAirline(data.airline_id.toString());
      setAirlineLabel(data.airline_name);
      fetchAirlineInfo();
    }

    setRegistration(data.aircraft_registration);

    setCallsign(data.callsign);

    if (data.flight_time) {
      const fecthedTime = data.flight_time.toString();
      setFlightTime(
        fecthedTime.replace(/[^0-9]/g, "").padStart(4, "0") !== "0000"
          ? fecthedTime.replace(/[^0-9]/g, "").padStart(4, "0")
          : "",
      );
    }

    if (data.flight_number) {
      setFlightNumber(data.flight_number);
    }

    setAddonsValue(
      data.addons.map((addon) => ({
        value: addon.id ? addon.id.toString() : "",
        label: addon.name,
      })),
    );
  }, [data]);

  const loadLocationAirportOptions = (
    inputValue: string,
    callback: (options: { value: string; label: string }) => void,
  ) => {
    axios
      .get("/api/v1/data/airports", {
        params: {
          q: inputValue
        }
      })
      .then((response) => {
        const airportOptions = response.data.map(
          (airport: { id: string; gps_code: string; name: string }) => ({
            value: airport.id,
            label: `${airport.gps_code} - ${airport.name}`,
          }),
        );
        callback(airportOptions);
      });
  };

  const loadDepartureOptions = (
    inputValue: string,
    callback: (options: { value: string; label: string }) => void,
  ) => {
    axios
      .get("/api/v1/data/airports", {
        params: {
          q: inputValue
        }
      })
      .then((response) => {
        const airportOptions = response.data.map(
          (airport: { id: string; gps_code: string; name: string }) => ({
            value: airport.id,
            label: `${airport.gps_code} - ${airport.name}`,
          }),
        );
        callback(airportOptions);
      });
  };

  const loadArrivalOptions = (
    inputValue: string,
    callback: (options: { value: string; label: string }) => void,
  ) => {
    axios
      .get("/api/v1/data/airports", {
        params: {
          q: inputValue
        }
      })
      .then((response) => {
        const airportOptions = response.data.map(
          (airport: { id: string; gps_code: string; name: string }) => ({
            value: airport.id,
            label: `${airport.gps_code} - ${airport.name}`,
          }),
        );
        callback(airportOptions);
      });
  };

  const loadAircraftOptions = (
    inputValue: string,
    callback: (options: { value: string; label: string }) => void,
  ) => {
    axios
      .get("/api/v1/data/aircraft", {
        params: {
          q: inputValue,
          flightsim_id: flightsim
        }
      })
      .then((response) => {
        // Axios automatically parses JSON, no need for JSON.parse
        const planesOptions = response.data.map(
          ({ id: value, name: label }: { id: string; name: string }) => ({
            value,
            label,
          }),
        );
        callback(planesOptions);
      });
  };

  const loadAirlineOptions = (
    inputValue: string,
    callback: (options: { value: string; label: string }) => void,
  ) => {
    axios
      .get("/api/v1/data/airlines", {
        params: {
          q: inputValue
        }
      })
      .then((response) => {
        // Axios automatically parses JSON, no need for JSON.parse
        const airlinesOptions = response.data.map(
          ({ id: value, name: label }: { id: string; name: string }) => ({
            value,
            label,
          }),
        );
        callback(airlinesOptions);
      });
  };

  const loadAddonsOptions = (
    inputValue: string,
    callback: (options: { value: string; label: string }) => void,
  ) => {
    axios
      .get("/api/v1/data/addons", {
        params: {
          q: inputValue,
          flightsim
        }
      })
      .then((response) => {
        const airportOptions = response.data.map(
          ({ id: value, name: label }: { id: string; name: string }) => ({
            value,
            label,
          }),
        );
        callback(airportOptions);
      });
  };

  return (
    <>
      {!loading && data && (
        <>
          <Modal isOpen={attributionModal} setIsOpen={setAttributionModal}>
            <h2>Share preview</h2>
            <div className="w-full lg:w-[80%] mx-auto mb-4 mt-6">
              <ImageDisplay
                image={data.image}
                alt={`${data.aircraft_registration || data.aircraft_code} ${locationPrefixConverter(data.location_prefix)} ${data.location_airport_icao ?? data.location_string}, screenshot by ${data.user_username}`}
                aspectRatio={data.aspect_ratio}
                previewHash={previewHash}
              />
            </div>
            <div className="mt-4">
              <ShareLinkComponent
                id={id.toString()}
                url={`https://simpictures.com/picture/preview/${data.preview_uuid}`}
                shareText="Check out this picture!"
              />
            </div>
            <StyledButton
              text="Ok"
              icon={faCheck}
              onClick={() => setAttributionModal(false)}
              buttonClassName="btn btn-blue"
              className="text-white mt-4 inline-block"
            />
          </Modal>
          <ImageFullscreen
            fullscreen={fullscreen}
            setFullscreen={setFullscreen}
            image={data.image}
            alt={`${locationPrefixConverter(data.location_prefix)} ${data.location_airport_icao ? data.location_airport_name + " (" + data.location_airport_icao + ")" : data.location_string}`}
            aspectRatio={data.aspect_ratio}
            previewHash={previewHash}
            noRounded
          />
        </>
      )}
      <div
        id={id.toString()}
        ref={inViewRef}
        className={clsx(
          "block-element with-border mb-4 pt-4",
          initialAnimation !== "none" && "duration-500 ease-out",
          inViewVisible ? "opacity-100" : "opacity-0",
          initialAnimation === "slideInUp" &&
            (inViewVisible ? "translate-y-0" : "translate-y-4"),
        )}
      >
        {!loading && data ? (
          <>
            <div>
              <form
                onSubmit={(e) => {
                  handleSubmit(e, formAction);
                }}
              >
                <ImageDisplay
                  image={data.image}
                  alt={`${data.aircraft_registration || data.aircraft_code} ${locationPrefixConverter(data.location_prefix)} ${data.location_airport_icao ?? data.location_string}, screenshot by ${data.user_username}`}
                  aspectRatio={data.aspect_ratio}
                  previewHash={previewHash}
                  onClick={() => setFullscreen(true)}
                  noRounded
                />
                <input type="hidden" name="pictureId" value={data.id} />
                <div className="px-6 py-6">
                  <div className="relative">
                    <div className="flex flex-col sm:flex-row">
                      <div>
                        <Link
                          href={`/member/${data.user_username}`}
                          className="flex flex-row group"
                        >
                          <div className="mr-4">
                            <div className="relative w-[50px] h-[50px] with-border-group rounded-full">
                              <Image
                                {...pfpWithPreview(
                                  data.user_pfp,
                                  data.user_pfp_preview_hash,
                                )}
                                fill
                                alt="profile picture"
                                quality={100}
                                className="rounded-full"
                              />
                            </div>
                          </div>
                          <div>
                            <span className="font-bold text-xl block whitespace-nowrap">
                              {data.user_username}
                            </span>
                            <span className="text-color-secondary text-sm block whitespace-nowrap">
                              {displayDate(new Date(data.created_at))}
                            </span>
                          </div>
                        </Link>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4">
                    <div className="flex flex-col flex-1 py-1">
                      <div className="flex flex-row w-full my-0 justify-end gap-4">
                        <div
                          className="flex items-center cursor-pointer group gap-1"
                          onClick={() => {
                            navigator.clipboard.writeText(data.id.toString());
                          }}
                        >
                          <RoundedButton
                            icon={faCopy}
                          />
                          <span className="leading-10 text-color-secondary select-none px-1 text-sm">
                            Copy ID
                          </span>
                        </div>
                        <div
                          className="flex items-center cursor-pointer group gap-1"
                          onClick={() => {
                            setAttributionModal(true);
                          }}
                        >
                          <RoundedButton icon={faShare} />
                          <span className="leading-10 text-color-secondary select-none px-1 text-sm">
                            Share
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-row py-1 grow">
                        <div className="flex flex-col w-4 mr-4 items-center">
                          <FontAwesomeIcon
                            icon={faDisplay}
                            className="text-color-secondary mt-1"
                          />
                        </div>
                        <div className="flex flex-col">
                          <span>{data.flightsim_name}</span>
                        </div>
                      </div>
                      <div className="flex flex-row py-1">
                        <div className="flex flex-col w-4 mr-4 items-center">
                          <FontAwesomeIcon
                            icon={faPuzzlePiece}
                            className="text-color-secondary mt-1"
                          />
                        </div>
                        <div className="flex flex-col grow">
                          <StyledTextarea
                            label="Description"
                            icon={faPuzzlePiece}
                            placeholder="Description"
                            rows={5}
                            id="description"
                            name="description"
                            maxLength={1000}
                            defaultValue={data.description}
                          ></StyledTextarea>
                        </div>
                      </div>
                      <div className="flex flex-row py-1">
                        <div className="flex flex-col w-4 mr-4 items-center">
                          <FontAwesomeIcon
                            icon={faEarthAmericas}
                            className="text-color-secondary mt-1"
                          />
                        </div>
                        <div className="flex flex-col grow">
                          <StyledReactSelect
                            label="Location prefix"
                            id="locationPrefix"
                            options={locationPrefixOptionsArray}
                            icon={faLocationDot}
                            name="locationPrefix"
                            onChange={(
                              selected: { value: string; label: string } | null,
                            ) =>
                              setLocationType(selected ? selected.value : "")
                            }
                            value={{
                              value: locationType,
                              label: locationPrefixConverter(locationType),
                            }}
                            placeholder="Cruising above"
                            message={state.locationPrefix}
                          />
                          {locationType !== "cruise" ? (
                            <>
                              <StyledReactAsyncSelect
                                label="Location ICAO"
                                id="locationAirportselect"
                                cacheOptions
                                loadOptions={loadLocationAirportOptions}
                                defaultOptions
                                icon={faLocationDot}
                                name="locationAirport"
                                placeholder="EFHK"
                                onChange={(
                                  selected: {
                                    value: string;
                                    label: string;
                                  } | null,
                                ) => {
                                  setLocationAirport(
                                    selected ? selected.value : "",
                                  );
                                  setLocationAirportLabel(
                                    selected ? selected.label : "",
                                  );
                                }}
                                value={
                                  locationType !== "cruise"
                                    ? {
                                        value: locationAirport,
                                        label: locationAirportLabel,
                                      }
                                    : null
                                }
                                message={state.locationAirport}
                              />
                            </>
                          ) : (
                            <>
                              <StyledInput
                                label="Custom location"
                                icon={faLocationDot}
                                type="text"
                                placeholder="The Pacific Ocean"
                                id="customLocation"
                                name="locationString"
                                maxLength={100}
                                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                                  setLocationString(e.target.value)
                                }
                                value={
                                  locationType === "cruise"
                                    ? locationString
                                    : ""
                                }
                                message={state.locationString}
                              />
                            </>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-row py-1">
                        <div className="flex flex-col w-4 mr-4 items-center">
                          <FontAwesomeIcon
                            icon={faLocationDot}
                            className="text-color-secondary mt-1"
                          />
                          <Image
                            alt="Route line"
                            src={"/line.svg"}
                            height={50}
                            width={2}
                            className="my-2 select-none"
                          />
                          <FontAwesomeIcon
                            icon={faLocationDot}
                            className="text-color-secondary mb-1"
                          />
                        </div>
                        <div className="flex flex-col grow">
                          <StyledReactAsyncSelect
                            label="Departure"
                            id="departureSelect"
                            cacheOptions
                            loadOptions={loadDepartureOptions}
                            defaultOptions
                            icon={faPlaneDeparture}
                            name="departure"
                            onChange={(
                              e: { value: string; label: string } | null,
                            ) => {
                              setDeparture(e ? e.value : "");
                              setDepartureLabel(e ? e.label : "");
                            }}
                            value={
                              departure
                                ? { value: departure, label: departureLabel }
                                : null
                            }
                            placeholder="EFHK - Helsinki Vantaa Airport"
                            message={state.departure}
                          />
                          <StyledReactAsyncSelect
                            label="Arrival"
                            id="arrivalSelect"
                            cacheOptions
                            loadOptions={loadArrivalOptions}
                            defaultOptions
                            icon={faPlaneArrival}
                            name="arrival"
                            onChange={(
                              e: { value: string; label: string } | null,
                            ) => {
                              setArrival(e ? e.value : "");
                              setArrivalLabel(e ? e.label : "");
                            }}
                            value={
                              arrival
                                ? { value: arrival, label: arrivalLabel }
                                : null
                            }
                            placeholder="EFRO - Rovaniemi Airport"
                            message={state.arrival}
                          />
                          <StyledInput
                            label="Block time"
                            icon={faClock}
                            type="text"
                            placeholder="0000"
                            id="flightTime"
                            name="flightTime"
                            maxLength={4}
                            value={flightTime}
                            onChange={(e: ChangeEvent<HTMLInputElement>) =>
                              setFlightTime(
                                e.target.value.replace(/[^0-9]/g, ""),
                              )
                            }
                            message={state.flightTime}
                            onFocus={(e: FocusEvent<HTMLInputElement>) =>
                              e.target.select()
                            }
                            onBlur={() => {
                              setFlightTime((flightTime) =>
                                flightTime
                                  .replace(/[^0-9]/g, "")
                                  .padStart(4, "0") !== "0000"
                                  ? flightTime
                                      .replace(/[^0-9]/g, "")
                                      .padStart(4, "0")
                                  : "",
                              );
                            }}
                          />
                        </div>
                      </div>
                      <div className="flex flex-row py-1">
                        <div className="flex flex-col w-4 mr-4 items-center">
                          <FontAwesomeIcon
                            icon={faPlane}
                            className="text-color-secondary mt-1"
                          />
                        </div>
                        <div className="flex flex-col grow">
                          <StyledReactAsyncSelect
                            label="Aircraft"
                            id="aircraftSelect"
                            cacheOptions
                            loadOptions={loadAircraftOptions}
                            defaultOptions
                            icon={faPlane}
                            name="aircraft"
                            onChange={(e: { value: string; label: string }) => {
                              setAircraft(e.value || "");
                              setAircraftLabel(e.label || "");
                            }}
                            value={
                              aircraftLabel
                                ? { value: aircraft, label: aircraftLabel }
                                : null
                            }
                            placeholder="Default C172"
                            message={
                              state.aircraft
                                ? state.aircraft
                                : !data.aircraft_id && !aircraftLabel
                                  ? data.aircraft_name
                                  : ""
                            }
                          />
                          <StyledReactAsyncSelect
                            label="Airline"
                            id="airlineSelect"
                            cacheOptions
                            loadOptions={loadAirlineOptions}
                            defaultOptions
                            icon={faBuilding}
                            name="airline"
                            onChange={async (e: {
                              value: string;
                              label: string;
                            }) => {
                              const airlineId = e.value || "";
                              setAirline(airlineId);
                              setAirlineLabel(e.label || "");

                              if (e.value) {
                                axios
                                  .get(`/api/v1/data/airline/${e.value}`)
                                  .then((response) => {
                                    const airline = response.data;
                                    setAirlineInfo(airline);
                                  });
                              } else {
                                setAirlineInfo(null); // or whatever the default value should be
                              }
                            }}
                            value={
                              airlineLabel
                                ? { value: airline, label: airlineLabel }
                                : null
                            }
                            placeholder="Lufthansa"
                            message={
                              state.airline
                                ? state.airline
                                : !data.airline_id && !airlineLabel
                                  ? data.airline_name
                                  : ""
                            }
                          />
                          {airlineInfo && (
                            <WarningBlock className="my-2">
                              <h3>Airline information:</h3>
                              <p>
                                <b>Callsign:</b> {airlineInfo.callsign}
                              </p>
                              <p>
                                <b>ICAO:</b> {airlineInfo.icao}
                              </p>
                              <p>
                                <b>IATA:</b> {airlineInfo.iata}
                              </p>
                            </WarningBlock>
                          )}
                          <StyledInput
                            label="Aircraft registration"
                            icon={faPlane}
                            type="text"
                            placeholder="OY-GKN"
                            id="aircraftReg"
                            name="aircraftReg"
                            maxLength={8}
                            value={registration}
                            onChange={(e: ChangeEvent<HTMLInputElement>) =>
                              setRegistration(
                                e.target.value
                                  .replace(/[^a-zA-Z0-9-]/g, "")
                                  .toUpperCase(),
                              )
                            }
                            message={state.aircraftReg}
                          />
                        </div>
                      </div>
                      <div className="flex flex-row py-1">
                        <div className="flex flex-col w-4 mr-4 items-center">
                          <FontAwesomeIcon
                            icon={faWalkieTalkie}
                            className="text-color-secondary mt-1"
                          />
                        </div>
                        <div className="flex flex-col grow">
                          <StyledInput
                            label="Callsign"
                            icon={faWalkieTalkie}
                            type="text"
                            placeholder="BAW96E"
                            id="callsign"
                            name="callsign"
                            maxLength={8}
                            value={callsign}
                            onChange={(e: ChangeEvent<HTMLInputElement>) =>
                              setCallsign(
                                e.target.value
                                  .replace(/[^a-zA-Z0-9]/g, "")
                                  .toUpperCase(),
                              )
                            }
                            message={state.callsign}
                          />
                          <StyledInput
                            label="Flight number"
                            icon={faHashtag}
                            type="text"
                            placeholder="BA996"
                            id="flightNumber"
                            name="flightNumber"
                            maxLength={8}
                            value={flightNumber}
                            onChange={(e: ChangeEvent<HTMLInputElement>) =>
                              setFlightNumber(
                                e.target.value
                                  .replace(/[^a-zA-Z0-9]/g, "")
                                  .toUpperCase(),
                              )
                            }
                            message={state.flightNumber}
                          />
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-row py-1">
                      <div className="flex flex-col w-4 mr-4 items-center">
                        <FontAwesomeIcon
                          icon={faPuzzlePiece}
                          className="text-color-secondary mt-1"
                        />
                      </div>
                      <div className="flex flex-col grow">
                        {addonsValue.map(
                          (addon: { value: string; label: string }, i) => (
                            <div
                              className="flex gap-4"
                              key={"addonSelect-" + i}
                            >
                              <div className="grow">
                                <StyledReactAsyncSelect
                                  label="Addons"
                                  id={"addonSelect-" + i}
                                  cacheOptions
                                  loadOptions={loadAddonsOptions}
                                  defaultOptions
                                  icon={faPuzzlePiece}
                                  name="addons"
                                  value={addonsValue[i]}
                                  onChange={(selected: {
                                    readonly label: string;
                                    readonly value: string;
                                  }) =>
                                    setAddonsValue((state) => {
                                      const newState = [...state];
                                      newState[i] = selected;
                                      return newState;
                                    })
                                  }
                                  placeholder="addon"
                                  message={!addon.value ? addon.label : ""}
                                />
                              </div>
                              <RoundedButton
                                icon={faXmark}
                                onClick={() =>
                                  setAddonsValue((prevData) =>
                                    prevData.filter((_, index) => index !== i),
                                  )
                                }
                                className="mt-8"
                              />
                            </div>
                          ),
                        )}
                        <StyledReactAsyncSelect
                          id={"addonSelect-new"}
                          cacheOptions
                          loadOptions={loadAddonsOptions}
                          defaultOptions
                          icon={faPuzzlePiece}
                          name="addons"
                          placeholder="new addon"
                          message={state.addons}
                          value={addAddonValue}
                          onChange={(
                            selected: { value: string; label: string } | null,
                          ) => {
                            if (!selected) return;
                            setAddonsValue((prevState) => {
                              const newState = [...prevState];
                              newState.push(selected);
                              return newState;
                            });
                            setAddAddonValue(null);
                          }}
                        />
                      </div>
                    </div>
                    <div className="flex flex-row py-1">
                      <div className="flex flex-col w-4 mr-4 items-center">
                        <FontAwesomeIcon
                          icon={faCopyright}
                          className="text-color-secondary mt-1"
                        />
                      </div>
                      <div className="flex flex-col">
                        <span>
                          {data.usage_outside
                            ? "Creative Commons BY-ND 4.0"
                            : "All Rights Reserved"}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-row py-1">
                      <div className="flex flex-col w-4 mr-4 items-center">
                        <FontAwesomeIcon
                          icon={faCheck}
                          className="text-color-secondary mt-1"
                        />
                      </div>
                      <div className="flex flex-col grow">
                        <label className="block mb-2">Moderation</label>
                        <StyledTextarea
                          icon={faNoteSticky}
                          placeholder="Notes"
                          rows={3}
                          id="notes"
                          name="notes"
                          maxLength={1000}
                          message={state.submissionNotes}
                          defaultValue={data.notes}
                        ></StyledTextarea>
                        <StyledSelect
                          name="action"
                          id="action"
                          required
                          value={actionValue}
                          onChange={(e) =>
                            setActionValue(
                              e.target.value as "edit" | "reject" | "accept",
                            )
                          }
                        >
                          <option value="save">Save updates</option>
                          <option value="reject">Reject</option>
                          <option value="accept">Accept</option>
                        </StyledSelect>
                        <div
                          className={`${actionValue !== "reject" && "hidden"}`}
                        >
                          <StyledTextarea
                            icon={faComment}
                            placeholder="Rejection message"
                            rows={3}
                            id="submissionMessage"
                            name="submissionMessage"
                            maxLength={800}
                            defaultValue={submissionMessage}
                            onChange={(e) =>
                              setSubmissionMessage(e.target.value)
                            }
                            message={
                              !state.submissionMessage &&
                              submissionMessage.length === 0
                                ? "Required"
                                : state.submissionMessage
                            }
                            withCount
                            required={actionValue === "reject"}
                          ></StyledTextarea>
                          <Checkbox
                            id="allowAppeals"
                            name="allowAppeals"
                            onChange={() => {}}
                            className="mb-4"
                          >
                            Allow appeals
                          </Checkbox>
                        </div>
                        {state.message === "success" ? (
                          "Successfully taken the decision"
                        ) : state.message === "Picture not found" ||
                          state.message === "Decision already taken" ? (
                          state.message
                        ) : (
                          <>
                            <div className="flex flex-row space-x-2 mb-4 mt-4">
                              <StyledButton
                                icon={faCheck}
                                text="Submit"
                                className="text-white flex-1"
                                buttonClassName="btn-blue"
                                submit
                              />
                            </div>
                            <FormMessage>{state.message}</FormMessage>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </form>
            </div>
          </>
        ) : (
          <PictureSkeleton />
        )}
      </div>
    </>
  );
}
