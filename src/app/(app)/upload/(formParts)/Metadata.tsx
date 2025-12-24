"use client";

import {
  useEffect,
  useState,
  useContext,
  ChangeEvent,
  FocusEvent,
} from "react";

import ThemedReactAsyncCreatableSelect from "@/app/components/ThemedReactAsyncCreatableSelect";
import ThemedReactAsyncSelect from "@/app/components/ThemedReactAsyncSelect";
import ThemedReactSelect from "@/app/components/ThemedReactSelect";
import Textarea from "@/app/components/Textarea";
import Input from "@/app/components/Input";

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
import Radio from "@/app/components/Radio";
import { UploadContext } from "../Form";
import Image from "next/image";
import locationPrefixOptionsArray from "@/lib/locationPrefixOptionsArray";
import FormMessage from "@/app/components/FormMessage";
import { ThemedLink } from "@/app/components/ThemedLink";
import Select from "@/app/components/Select";
import WarningBlock from "@/app/components/WarningBlock";
import axios from "axios";
import { Controller } from "react-hook-form";

export default function MetadataPart() {
  const { step, setStep, previewURL, ratio, croppedAreaPixels, errors, watch, control, getValues } =
    useContext(UploadContext);

  if(!watch || !control || !getValues) return null;
  const [croppedImagePreviewURL, setCroppedImagePreviewURL] = useState("");

  const flightsimValue = watch("flightsim");
  const [flightsimLabel, setFlightsimLabel] = useState("");
  const [aircraftLabel, setAircraftLabel] = useState("");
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
  const [locationAirportInput, setLocationAirportInput] = useState<string>("");
  const [locationStringInput, setLocationStringInput] = useState<string>("");
  const locationString = locationType === "cruise" ? locationStringInput : "";
  const locationAirport = locationType !== "cruise" ? locationAirportInput : "";
  const [flightNumber, setFlightNumber] = useState<string>("");
  const [callsign, setCallsign] = useState<string>("");
  const [flightTime, setFlightTime] = useState<string>("");
  const [addonsValue, setAddonsValue] = useState<
    {
      readonly label: string;
      readonly value: string;
    }[]
  >([]);
  const [license, setLicense] = useState<string>("");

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
          flightsim_id: getValues("flightsim"),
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
          flightsim_id: getValues("flightsim"),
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
    <div className="overflow-visible!">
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
      <div className="px-6 sm:px-12 py-8">
        { errors?.image && <FormMessage>{errors.image.message}</FormMessage> }
        <div>
          {croppedImagePreviewURL && (
            <Controller
              name="aircraft"
              control={control}
              render={({ field }) => 
                <ThemedReactAsyncSelect
                  label="Flight simulator"
                  required
                  id="flightsimSelect"
                  cacheOptions
                  loadOptions={loadFlightsimOptions}
                  defaultOptions
                  icon={faPlay}
                  name="flightsim"
                  value={field.value ? { value: field.value.toString(), label: flightsimLabel } : null}
                  onChange={(option: { value: string; label: string } | null) => {
                    field.onChange(option?.value);
                    setFlightsimLabel(option?.label ?? "");
                    // Clear aircraft and addons
                  }}
                  placeholder="X-Plane 12"
                  message={errors?.flightsim?.message}
                />
              }
            />
          )}
        </div>
        {flightsimValue && (
          <div>
            <div className="flex flex-col lg:flex-row">
              <div className="flex-1 lg:pr-4">
                <Controller
                  name="aircraft"
                  control={control}
                  render={({ field }) => 
                    <ThemedReactAsyncCreatableSelect
                      label="Aircraft"
                      required
                      id="aircraftSelect"
                      cacheOptions
                      loadOptions={loadAircraftOptions}
                      defaultOptions
                      icon={faPlane}
                      name="aircraft"
                      value={field.value ? { value: field.value.toString(), label: aircraftLabel } : null}
                      onChange={(
                        option: { value: string; label: string } | null,
                      ) => {
                        field.onChange(option?.value);
                        setAircraftLabel(option?.label ?? "");
                      }}
                      onCreateOption={(value: string) => {
                        field.onChange(`Custom: ${value}`);
                        setAircraftLabel(value);
                      }}
                      placeholder="Default C172"
                      message={errors?.aircraft?.message}
                    />
                  }
                />
              </div>
              <div className="flex-1">
                <Input
                  label="Aircraft registration"
                  icon={faPlane}
                  type="text"
                  placeholder="OY-GKN"
                  id="aircraftReg"
                  name="aircraftReg"
                  maxLength={8}
                  message={errors?.aircraftReg?.message}
                />
              </div>
            </div>
            <div className="flex flex-col lg:flex-row">
              <div className="flex-1 lg:pr-4">
                <ThemedReactAsyncSelect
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
                <ThemedReactAsyncSelect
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
                Airline type<span className="dark:text-sp-red-400 text-sp-red-400">*</span>
              </label>
              <div className="flex flex-row space-x-4">
                <div>
                  <Radio
                    name="airlineType"
                    value="withAirline"
                    text="Choose airline"
                    checked={isAirline === true}
                    onChange={() => setIsAirline(true)}
                    red={isAirline === null}
                  />
                </div>
                <div>
                  <Radio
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
                <ThemedReactAsyncCreatableSelect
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
                <Input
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
                <Input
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
                <Input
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
                <ThemedReactSelect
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
                  <ThemedReactAsyncSelect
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
                          setLocationAirportInput("");
                          return;
                        }
                        axios
                          .get(`/api/v1/data/airport/${selected.value}`)
                          .then((response) => {
                            const airport = response.data;
                            setLocationAirportInput(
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
                  <Input
                    label="Custom location"
                    required
                    icon={faLocationDot}
                    type="text"
                    placeholder="The Pacific Ocean"
                    id="CustomLocation"
                    name="locationString"
                    maxLength={100}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      setLocationStringInput(e.target.value)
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
              <ThemedReactAsyncCreatableSelect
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
              <Textarea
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
              <Select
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
              </Select>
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
                    <ThemedLink
                      withIcon
                      href="https://creativecommons.org/licenses/by-nd/4.0/"
                      isExternal
                    >
                      Creative Commons BY-ND 4.0
                    </ThemedLink>
                    .
                  </p>
                </WarningBlock>
              )}
            </div>
            <div>
              <FormMessage>{state.message}</FormMessage>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
