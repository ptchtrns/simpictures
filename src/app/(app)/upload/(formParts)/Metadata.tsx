"use client";

import {
  useEffect,
  useState,
  useContext,
  ChangeEvent,
  FocusEvent,
} from "react";

import StyledReactAsyncCreatableSelect from "@/app/components/styledComponents/StyledReactAsyncCreatableSelect";
import StyledReactAsyncSelect from "@/app/components/styledComponents/StyledReactAsyncSelect";
import StyledReactSelect from "@/app/components/styledComponents/StyledReactSelect";
import StyledTextarea from "@/app/components/styledComponents/StyledTextarea";
import StyledInput from "@/app/components/styledComponents/StyledInput";

import {
  faPlay,
  faPlane,
  faBuilding,
  faPlaneDeparture,
  faPlaneArrival,
  faWalkieTalkie,
  faHashtag,
  faLocationDot,
  faClock,
  faPuzzlePiece,
  faAlignLeft,
} from "@fortawesome/free-solid-svg-icons";
import StyledRadio from "@/app/components/styledComponents/StyledRadio";
import { UploadContext } from "../Form";
import Image from "next/image";
import Checkbox from "@/app/components/styledComponents/Checkbox";
import locationPrefixOptionsArray from "@/lib/locationPrefixOptionsArray";
import FormMessage from "@/app/components/FormMessage";
import { StyledLink } from "@/app/components/styledComponents/StyledLink";
import StyledSelect from "@/app/components/styledComponents/StyledSelect";
import WarningBlock from "@/app/components/WarningBlock";
import axios from "axios";

export default function MetadataPart() {
  const { step, setStep, previewURL, ratio, croppedAreaPixels, state } =
    useContext(UploadContext);

  const [croppedImagePreviewURL, setCroppedImagePreviewURL] = useState("");

  const [flightsim, setFlightsim] = useState("");
  const [aircraft, setAircraft] = useState("");
  const [aircraftValue, setAircraftValue] = useState<{
    readonly label: string;
    readonly value: string;
  } | null>(null);
  const [airline, setAirline] = useState("");
  const [airlineValue, setAirlineValue] = useState<{
    readonly label: string;
    readonly value: string;
  } | null>(null);
  const [departure, setDeparture] = useState(""); // eslint-disable-line @typescript-eslint/no-unused-vars
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [departureValue, setDepartureValue] = useState<{
    readonly label: string;
    readonly value: string;
  } | null>(null);
  const [arrival, setArrival] = useState(""); // eslint-disable-line @typescript-eslint/no-unused-vars
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [arrivalValue, setArrivalValue] = useState<{
    readonly label: string;
    readonly value: string;
  } | null>(null);
  const [registration, setRegistration] = useState<string>("");
  const [isAirline, setIsAirline] = useState<boolean | null>(null);
  const [locationType, setLocationType] = useState<string>("");
  const [locationAirport, setLocationAirport] = useState<string>("");
  const [locationString, setLocationString] = useState<string>("");
  const [flightNumber, setFlightNumber] = useState<string>("");
  const [callsign, setCallsign] = useState<string>("");
  const [flightTime, setFlightTime] = useState<string>("");
  const [agree, setAgree] = useState<boolean>(false);
  const [addonsValue, setAddonsValue] = useState<
    {
      readonly label: string;
      readonly value: string;
    }[]
  >([]);
  const [license, setLicense] = useState<string>("");

  useEffect(() => {
    // reset custom location and icao location values on location prefix change
    setLocationString("");
    setLocationAirport("");
  }, [locationType]);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (state.message === "OK") setStep(5);
  }, [state, setStep]);

  useEffect(() => {
    // this useEffect is used to update step from 3 to 4, which means that the form is filled in and the information can be submitted
    if (step !== 3 && step !== 4) return;
    if (!flightsim) return setStep(3);
    if (!aircraft) return setStep(3);
    if ((isAirline && !airline) || isAirline == null) return setStep(3);
    if (!locationType) return setStep(3);
    if (locationType === "cruise" && !locationString) return setStep(3);
    if (locationType !== "cruise" && !locationAirport) return setStep(3);
    if (!agree) return setStep(3);
    if (!license) return setStep(3);
    return setStep(4);
  }, [
    flightsim,
    aircraft,
    airline,
    registration,
    isAirline,
    locationType,
    locationString,
    locationAirport,
    flightNumber,
    callsign,
    flightTime,
    license,
    agree,
    step,
    setStep,
  ]);

  useEffect(() => {
    const image = new window.Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d")!;

      // Set canvas dimensions to the cropped area
      canvas.width = croppedAreaPixels.width;
      canvas.height = croppedAreaPixels.height;

      // Draw the cropped portion of the image onto the canvas
      context.drawImage(
        image,
        croppedAreaPixels.x,
        croppedAreaPixels.y,
        croppedAreaPixels.width,
        croppedAreaPixels.height,
        0,
        0,
        canvas.width,
        canvas.height,
      );

      // Convert the cropped canvas to a Data URL
      const croppedDataURL = canvas.toDataURL("image/jpeg"); // You can change 'image/jpeg' to 'image/png' if needed

      // Set the cropped image as the source for the <img> tag
      setCroppedImagePreviewURL(croppedDataURL);
      canvas.parentNode?.removeChild(canvas);
    };
    image.src = previewURL;
  }, [croppedAreaPixels, previewURL]);

  const loadFlightsimOptions = (
    inputValue: string,
    callback: (options: { value: string; label: string }) => void,
  ) => {
    axios
      .get("/api/v1/data/flightsims", {
        params: {
          q: inputValue,
        },
      })
      .then((response) => {
        // Axios automatically parses JSON, no need for JSON.parse
        const flightsimOptions = response.data.map(
          ({ id: value, name: label }: { id: string; name: string }) => ({
            value,
            label,
          }),
        );
        callback(flightsimOptions);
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
          flightsim_id: flightsim,
        },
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
          q: inputValue,
        },
      })
      .then((response) => {
        const airlinesOptions = response.data.map(
          ({ id: value, name: label }: { id: string; name: string }) => ({
            value,
            label,
          }),
        );
        callback(airlinesOptions);
      });
  };

  const loadDepartureOptions = (
    inputValue: string,
    callback: (options: { value: string; label: string }) => void,
  ) => {
    axios
      .get("/api/v1/data/airports", {
        params: {
          q: inputValue,
        },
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
          q: inputValue,
        },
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

  const loadLocationAirportOptions = (
    inputValue: string,
    callback: (options: { value: string; label: string }) => void,
  ) => {
    axios
      .get("/api/v1/data/airports", {
        params: {
          q: inputValue,
        },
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

  const loadAddonsOptions = (
    inputValue: string,
    callback: (options: { value: string; label: string }) => void,
  ) => {
    axios
      .get("/api/v1/data/addons", {
        params: {
          q: inputValue,
          flightsim_id: flightsim,
        },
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
    <div className="px-6 sm:px-12 py-8 !overflow-visible">
      <div className={`w-full relative mb-4`} style={{ aspectRatio: ratio }}>
        {croppedImagePreviewURL && (
          <Image
            src={croppedImagePreviewURL}
            alt="Image preview"
            fill={true}
            className="object-contain rounded-lg"
          />
        )}
      </div>
      <FormMessage>{state.picture}</FormMessage>
      <div>
        {croppedImagePreviewURL && (
          <StyledReactAsyncSelect
            label="Flight simulator"
            required
            id="flightsimSelect"
            cacheOptions
            loadOptions={loadFlightsimOptions}
            defaultOptions
            icon={faPlay}
            name="flightsim"
            onChange={(selected: { value: string; label: string }) => {
              setFlightsim("");
              setTimeout(() => {
                // timeout here is because the flightsim change to "" is not being registered without it
                setFlightsim(selected ? selected.value : "");
              }, 100);
              setAircraft("");
              setAircraftValue(null);
              setAddonsValue([]);
            }}
            placeholder="X-Plane 12"
            message={state.flightsim}
          />
        )}
      </div>
      {flightsim && (
        <div>
          <div className="flex flex-col lg:flex-row">
            <div className="flex-1 lg:pr-4">
              <StyledReactAsyncCreatableSelect
                label="Aircraft"
                required
                id="aircraftSelect"
                cacheOptions
                loadOptions={loadAircraftOptions}
                defaultOptions
                icon={faPlane}
                name="aircraft"
                onChange={(
                  selected: { value: string; label: string } | null,
                ) => {
                  setAircraftValue(selected);
                  setAircraft(selected ? selected.value : "");
                }}
                onCreateOption={(e: string) => {
                  setAircraftValue({ label: e, value: `Custom: ${e}` });
                  setAircraft(`Custom: ${e}`);
                }}
                placeholder="Default C172"
                message={state.aircraft || !aircraft ? "Required" : ""}
                value={aircraftValue}
              />
            </div>
            <div className="flex-1">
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
                    e.target.value.replace(/[^a-zA-Z0-9-]/g, "").toUpperCase(),
                  )
                }
                message={state.aircraftReg}
              />
            </div>
          </div>
          <div className="flex flex-col lg:flex-row">
            <div className="flex-1 lg:pr-4">
              <StyledReactAsyncSelect
                label="Departure"
                id="departureSelect"
                cacheOptions
                loadOptions={loadDepartureOptions}
                defaultOptions
                icon={faPlaneDeparture}
                name="departure"
                onChange={(
                  selected: { value: string; label: string } | null,
                ) => {
                  async function fetch() {
                    if (!selected) {
                      setDeparture("");
                      setDepartureValue(null);
                      return;
                    }
                    axios
                      .get(`/api/v1/data/airport/${selected.value}`)
                      .then((response) => {
                        const airport = response.data;
                        setDeparture(`${airport.gps_code} - ${airport.name}`);
                        setDepartureValue(selected);
                      });
                  }
                  fetch();
                }}
                placeholder="EFHK - Helsinki Vantaa Airport"
                message={state.departure}
              />
            </div>
            <div className="flex-1">
              <StyledReactAsyncSelect
                label="Arrival"
                id="arrivalSelect"
                cacheOptions
                loadOptions={loadArrivalOptions}
                defaultOptions
                icon={faPlaneArrival}
                name="arrival"
                onChange={(
                  selected: { value: string; label: string } | null,
                ) => {
                  async function fetch() {
                    if (!selected) {
                      setArrival("");
                      setArrivalValue(null);
                      return;
                    }
                    axios
                      .get(`/api/v1/data/airport/${selected.value}`)
                      .then((response) => {
                        const airport = response.data;
                        setArrival(`${airport.gps_code} - ${airport.name}`);
                        setArrivalValue(selected);
                      });
                  }
                  fetch();
                }}
                placeholder="EFRO - Rovaniemi Airport"
                message={state.arrival}
              />
            </div>
          </div>
          <div className="mb-4">
            <label className="mb-2 block">
              Airline type<span className="text-color-warning">*</span>
            </label>
            <div className="flex flex-row space-x-4">
              <div>
                <StyledRadio
                  name="airlineType"
                  value="withAirline"
                  text="Choose airline"
                  checked={isAirline === true}
                  onChange={() => setIsAirline(true)}
                  red={isAirline === null}
                />
              </div>
              <div>
                <StyledRadio
                  name="airlineType"
                  value="withoutAirline"
                  text="Private/No airline"
                  checked={isAirline === false}
                  onChange={() => setIsAirline(false)}
                  red={isAirline === null}
                />
              </div>
            </div>
            <div className="mt-2">
              <FormMessage>{isAirline === null && "Required"}</FormMessage>
            </div>
          </div>
          {isAirline && (
            <div>
              <StyledReactAsyncCreatableSelect
                label="Airline"
                required
                id="airlineSelect"
                cacheOptions
                loadOptions={loadAirlineOptions}
                defaultOptions
                icon={faBuilding}
                name="airline"
                onChange={(
                  selected: { value: string; label: string } | null,
                ) => {
                  setAirlineValue(selected);
                  setAirline(selected ? selected.value : "");
                }}
                onCreateOption={(e: string) => {
                  setAirlineValue({ label: e, value: `Custom: ${e}` });
                  setAirline(`Custom: ${e}`);
                }}
                placeholder="Lufthansa"
                message={state.airline || !airline ? "Required" : ""}
                value={airlineValue}
              />
            </div>
          )}
          <div className="flex flex-col lg:flex-row lg:gap-4">
            <div className="flex-1">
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
                    e.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase(),
                  )
                }
                message={state.flightNumber}
              />
            </div>
            <div className="flex-1">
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
                    e.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase(),
                  )
                }
                message={state.callsign}
              />
            </div>
            <div className="flex-1">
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
                  setFlightTime(e.target.value.replace(/[^0-9]/g, ""))
                }
                message={state.flightTime}
                onFocus={(e: FocusEvent<HTMLInputElement>) => e.target.select()}
                onBlur={() => {
                  setFlightTime((flightTime) =>
                    flightTime.replace(/[^0-9]/g, "").padStart(4, "0") !==
                    "0000"
                      ? flightTime.replace(/[^0-9]/g, "").padStart(4, "0")
                      : "",
                  );
                }}
              />
            </div>
          </div>
          <div className="flex flex-col lg:flex-row">
            <div className="flex-1 lg:pr-4">
              <StyledReactSelect
                label="Location prefix"
                required
                id="locationPrefix"
                options={locationPrefixOptionsArray}
                icon={faLocationDot}
                name="locationPrefix"
                onChange={(selected: { value: string; label: string }) =>
                  setLocationType(selected ? selected.value : "")
                }
                placeholder="Cruising above"
                message={
                  state.locationPrefix || !locationType ? "Required" : ""
                }
              />
            </div>
            {locationType !== "cruise" && locationType && (
              <div className="flex-1">
                <StyledReactAsyncSelect
                  label="Location ICAO"
                  required
                  id="locationAirportselect"
                  cacheOptions
                  loadOptions={loadLocationAirportOptions}
                  defaultOptions
                  icon={faLocationDot}
                  name="locationAirport"
                  placeholder="EFHK - Helsinki Vantaa Airport"
                  onChange={(selected: { value: string; label: string }) => {
                    async function fetch() {
                      if (!selected) {
                        setLocationAirport("");
                        return;
                      }
                      axios
                        .get(`/api/v1/data/airport/${selected.value}`)
                        .then((response) => {
                          const airport = response.data;
                          setLocationAirport(
                            `${airport.gps_code} - ${airport.name}`,
                          );
                        });
                    }
                    fetch();
                  }}
                  message={
                    state.locationAirport || !locationAirport ? "Required" : ""
                  }
                />
              </div>
            )}
            {locationType === "cruise" && (
              <div className="flex-1">
                <StyledInput
                  label="Custom location"
                  required
                  icon={faLocationDot}
                  type="text"
                  placeholder="The Pacific Ocean"
                  id="CustomLocation"
                  name="locationString"
                  maxLength={100}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    setLocationString(e.target.value)
                  }
                  message={
                    state.locationString || !locationString ? "Required" : ""
                  }
                />
              </div>
            )}
            {!locationType && <div className="flex-1"></div>}
          </div>
          <div>
            <StyledReactAsyncCreatableSelect
              label="Addons"
              id="addonsSelect"
              cacheOptions
              loadOptions={loadAddonsOptions}
              defaultOptions
              icon={faPuzzlePiece}
              name="addons"
              isMulti={true}
              placeholder="Addons"
              message={state.addons}
              onChange={(
                selected: {
                  readonly label: string;
                  readonly value: string;
                }[],
              ) => {
                setAddonsValue(selected);
              }}
              onCreateOption={(selected: string) => {
                setAddonsValue((prev) => [
                  ...prev,
                  { label: selected, value: `Custom: ${selected}` },
                ]);
              }}
              value={addonsValue}
            />
          </div>
          <div>
            <StyledTextarea
              label="Description"
              icon={faAlignLeft}
              placeholder="Write a description"
              id="description"
              name="description"
              rows={8}
              maxLength={1000}
              message={state.description}
            />
          </div>
          <div className="mb-4">
            <StyledSelect
              name="license"
              value={license}
              onChange={(e) => setLicense(e.target.value)}
              label="License"
              id="licenseChoose"
              required
              message={!license ? "Required" : ""}
            >
              <option disabled value="">
                Select a license
              </option>
              <option>All Rights Reserved</option>
              <option>Creative Commons BY-ND 4.0</option>
            </StyledSelect>
            {license === "All Rights Reserved" && (
              <WarningBlock>
                <h3 className="font-bold my-2">All Rights Reserved</h3>
                <p className="my-2">
                  The image cannot be copied or redistributed without the
                  author&apos;s explicit permission. Sharing the URL to the
                  image on the website is allowed.
                </p>
              </WarningBlock>
            )}
            {license === "Creative Commons BY-ND 4.0" && (
              <WarningBlock>
                <h3 className="font-bold my-2">Creative Commons BY-ND 4.0</h3>
                <p className="my-2">
                  The image may be copied and distributed for any purpose,
                  including commercial use, provided attribution is given. Learn
                  more about this license here:{" "}
                  <StyledLink
                    withIcon
                    href="https://creativecommons.org/licenses/by-nd/4.0/"
                    isExternal
                  >
                    Creative Commons BY-ND 4.0
                  </StyledLink>
                  .
                </p>
              </WarningBlock>
            )}
          </div>
          <div>
            <div>
              <Checkbox
                checked={false}
                id="agree"
                name="agree"
                onChange={(e) => setAgree(e.target.value === "on")}
                message={state.agree}
                required
              >
                This content complies with{" "}
                <StyledLink href="/docs/guidelines" withIcon isExternal>
                  Guidelines
                </StyledLink>{" "}
              </Checkbox>
            </div>
          </div>
          <div>
            <FormMessage>{state.message}</FormMessage>
          </div>
        </div>
      )}
    </div>
  );
}
