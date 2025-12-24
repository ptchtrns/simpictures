"use client";

import {
  useEffect,
  useState,
  useContext,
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
  const { step, setStep, previewURL, ratio, croppedAreaPixels, errors, watch, control, register, getValues } =
    useContext(UploadContext);

  if(!watch || !control || !getValues || !register) return null;
  const [croppedImagePreviewURL, setCroppedImagePreviewURL] = useState("");

  const flightsimValue = watch("flightsim");
  const locationType = watch("locationType");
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
      <div className={`w-full relative`} style={{ aspectRatio: ratio }}>
        {croppedImagePreviewURL && (
          <Image
            src={croppedImagePreviewURL}
            alt="Image preview"
            fill={true}
            className="object-contain rounded-[11px]"
          />
        )}
      </div>
      <div className="p-6">
        { errors?.image && <FormMessage type="error">{errors.image.message}</FormMessage> }
        <h2>Enter metadata</h2>
        <div>
          {croppedImagePreviewURL && (
            <Controller
              name="flightsim"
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
                  value={field.value}
                  onChange={(option) => {
                    field.onChange(option);
                    // TODO: Clear aircraft and addons
                  }}
                  placeholder="X-Plane 12"
                  message={errors?.flightsim?.message}
                  contrast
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
                      value={field.value}
                      onChange={(option) => field.onChange(option)}
                      onCreateOption={(value: string) => field.onChange({ value: `Custom: ${value}`, label: `Custom: ${value}` })}
                      placeholder="Toliss A321"
                      message={errors?.aircraft?.message}
                      contrast
                    />
                  }
                />
              </div>
              <div className="flex-1">
                <Input
                  label="Aircraft registration"
                  icon={faPlane}
                  type="text"
                  placeholder="OH-LZG"
                  id="aircraftReg"
                  {...register("aircraftReg")}
                  maxLength={8}
                  message={errors?.aircraftReg?.message}
                  contrast
                />
              </div>
            </div>
            <div className="flex flex-col lg:flex-row">
              <div className="flex-1 lg:pr-4">
                <Controller
                  name="departure"
                  control={control}
                  render={({ field }) => 
                    <ThemedReactAsyncSelect
                      label="Departure"
                      id="departureSelect"
                      cacheOptions
                      loadOptions={loadDepartureOptions}
                      defaultOptions
                      icon={faPlaneDeparture}
                      name="departure"
                      value={field.value}
                      onChange={(option) => field.onChange(option?.value)}
                      placeholder="EFHK - Helsinki Vantaa Airport"
                      message={errors?.departure?.message}
                      contrast
                    />
                  }
                />
              </div>
              <div className="flex-1">
                <Controller
                  name="departure"
                  control={control}
                  render={({ field }) => 
                    <ThemedReactAsyncSelect
                      label="Arrival"
                      id="arrivalSelect"
                      cacheOptions
                      loadOptions={loadArrivalOptions}
                      defaultOptions
                      icon={faPlaneArrival}
                      name="arrival"
                      value={field.value}
                      onChange={(option) => field.onChange(option?.value)}
                      placeholder="EFRO - Rovaniemi Airport"
                      message={errors?.arrival?.message}
                      contrast
                    />
                  }
                />
              </div>
            </div>
            <div>
              <Controller
                name="airline"
                control={control}
                render={({ field }) => 
                  <ThemedReactAsyncCreatableSelect
                    label="Airline"
                    required
                    id="airlineSelect"
                    cacheOptions
                    loadOptions={loadAirlineOptions}
                    defaultOptions
                    icon={faBuilding}
                    name="airline"
                    value={field.value}
                    onChange={(option) => field.onChange(option?.value)}
                    onCreateOption={(value: string) => field.onChange({ value: `Custom: ${value}`, label: `Custom: ${value}` })}
                    placeholder="Finnair"
                    message={errors?.airline?.message}
                    contrast
                  />
                }
              />
            </div>
            <div className="flex flex-col lg:flex-row lg:gap-4">
              <div className="flex-1">
                <Input
                  label="Flight number"
                  icon={faHashtag}
                  type="text"
                  placeholder="AY545"
                  id="flightNumber"
                  {...register("flightNumber")}
                  maxLength={8}
                  message={errors?.flightNumber?.message}
                  contrast
                />
              </div>
              <div className="flex-1">
                <Input
                  label="Callsign"
                  icon={faWalkieTalkie}
                  type="text"
                  placeholder="FIN1ZR"
                  id="callsign"
                  {...register("callsign")} /* replace(/[^a-zA-Z0-9]/g, "").toUpperCase() */
                  maxLength={8}
                  message={errors?.callsign?.message}
                  contrast
                />
              </div>
              <div className="flex-1">
                <Input
                  label="Block time"
                  icon={faClock}
                  type="text"
                  placeholder="0000"
                  id="flightTime"
                  {...register("flightTime")} /* .replace(/[^0-9]/g, "" */
                  maxLength={4}
                  message={errors?.flightTime?.message}
                  contrast
/*                    flightTime.replace(/[^0-9]/g, "").padStart(4, "0") !==
                      "0000"
                        ? flightTime.replace(/[^0-9]/g, "").padStart(4, "0")
                        : "", */
                />
              </div>
            </div>
            <div className="flex flex-col lg:flex-row">
              <div className="flex-1 lg:pr-4">
                <Controller
                  name="locationType"
                  control={control}
                  render={({ field }) => 
                    <ThemedReactSelect
                      label="Location type"
                      required
                      id="locationType"
                      options={locationPrefixOptionsArray}
                      icon={faLocationDot}
                      name="locationType"
                      value={field.value}
                      onChange={(option) => field.onChange(option?.value)}
                      placeholder="Cruising above"
                      message={errors?.locationType?.type}
                      contrast
                    />
                  }
                />
              </div>
              {locationType && locationType.value !== "cruise" && (
                <div className="flex-1">
                  <Controller
                    name="locationAirport"
                    control={control}
                    render={({ field }) => 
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
                        value={field.value}
                        onChange={(option) => field.onChange(option?.value)}
                        message={errors?.locationAirport?.message}
                        contrast
                      />
                    }
                  />
                </div>
              )}
              {locationType && locationType.value === "cruise" && (
                <div className="flex-1">
                  <Input
                    label="Custom location"
                    required
                    icon={faLocationDot}
                    type="text"
                    placeholder="The Pacific Ocean"
                    id="CustomLocation"
                    {...register("customLocation")}
                    maxLength={100}
                    message={errors?.customLocation?.message}
                    contrast
                  />
                </div>
              )}
              {!locationType && <div className="flex-1"></div>}
            </div>
            <div>
              <Controller
                name="locationAirport"
                control={control}
                render={({ field }) => 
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
                    message={errors?.addons?.message}
                    onChange={(options) => field.onChange(options)}
                    onCreateOption={(selected: string) => {
                      const currentValue = Array.isArray(field.value) ? field.value : [];
                      field.onChange([
                        ...currentValue,
                        { label: `Custom: ${selected}`, value: `Custom: ${selected}` }
                      ]);
                    }}
                    value={addonsValue}
                    contrast
                  />
                }
              />
            </div>
            <div>
              <Textarea
                label="Description"
                icon={faAlignLeft}
                placeholder="Write a description"
                id="description"
                {...register("flightTime")}
                rows={8}
                maxLength={1000}
                message={errors?.description?.message}
                contrast
              />
            </div>
            <div>
              <Select
                label="License"
                id="licenseChoose"
                {...register("license", {
                  required: "Required",
                })}
                message={errors?.license?.message}
                contrast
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
              {errors?.root && <FormMessage type="error">{errors.root.message}</FormMessage>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
