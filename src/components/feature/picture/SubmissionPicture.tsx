"use client";

import ImageDisplay from "../pictureRefactored/PictureDisplay";
import Image from "next/image";
import Link from "next/link";
import {
  useEffect,
  useState,
} from "react";

import {
  faLocationDot,
  faPlane,
  faWalkieTalkie,
  faPuzzlePiece,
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

import PictureSkeleton from "../pictureRefactored/PictureSkeleton";

import { blurHashToDataURL } from "@/lib/utils/pixelsToBase64";
import locationTypeConverter from "@/lib/utils/locationTypeConverter";
import ThemedReactSelect from "@/components/common/ThemedReactSelect";
import locationTypes from "@/constants/locationTypes";
import Input from "@/components/common/Input";
import ThemedReactAsyncSelect from "@/components/common/ThemedReactAsyncSelect";
import Textarea from "@/components/common/Textarea";
import { Button } from "@/components/common/Button";
import submission, { SubmissionPayload } from "@/app/actions/moderation/submission";
import { pfpWithPreview } from "@/lib/utils/profileImages";
import { displayDate } from "@/lib/utils/displayDate";
import { RoundedButton } from "@/components/common/RoundedButton";
import WarningBlock from "@/components/common/WarningBlock";
import axios from "axios";
import Select from "@/components/common/Select";
import FormMessage from "@/components/common/FormMessage";
import PictureFullscreen from "../pictureRefactored/PictureFullscreen";
import Modal from "@/components/common/Modal";
import ShareLinkComponent from "@/components/common/ShareLinkComponent";
import BlockElement from "@/components/common/BlockElement";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { twMerge } from "tailwind-merge";
import clsx from "clsx";
import FormGroup from "@/components/common/FormGroup";
import { pgFullPicture } from "@/app/types/data/pgPicture";

type SubmissionFormInputs = {
  picture: number;
  aircraft: {
    value: string;
    label: string;
  };
  aircraftReg: string;
  airline?: {
    value: string;
    label: string;
  } | null;
  departure: {
    value: string;
    label: string;
  } | null;
  arrival: {
    value: string;
    label: string;
  } | null;
  flightNumber?: string;
  callsign: string;
  blockTime: string;
  locationType: {
    value: string;
    label: string;
  };
  locationAirport: {
    value: string;
    label: string;
  } | null;
  customLocation: string;
  description: string;
  addons: {
    value: string;
    label: string;
  }[];
  screenerNotes: string;
  rejectionReason: string;
  action: string;
};

export default function SubmissionPictureView({
  id,
}: {
  id: number;
}) {
  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<pgFullPicture | null>(null);
  const [previewHash, setPreviewHash] = useState<string>("");

  const { register, trigger, handleSubmit, setError, getValues, clearErrors, control, reset, formState: { errors, isSubmitSuccessful, isSubmitting } } = useForm<SubmissionFormInputs>();

  const { fields, append, remove } = useFieldArray({
    control,
    name: "addons"
  })

  const onSubmit = async (data: SubmissionFormInputs) => {
    const payload: SubmissionPayload = {
      picture: id,
      aircraft: data.aircraft?.value.startsWith("Custom: ") ? data.aircraft.value : Number(data.aircraft?.value),
      aircraftReg: data.aircraftReg,
      airline: data.airline?.value.startsWith("Custom: ") ? data.airline.value : data.airline ? Number(data.airline?.value) : undefined,
      departure: data.departure ? Number(data.departure.value) : undefined,
      arrival: data.arrival ? Number(data.arrival.value) : undefined,
      flightNumber: data.flightNumber,
      callsign: data.callsign,
      blockTime: data.blockTime ? data.blockTime : "0000",
      locationType: data.locationType?.value ?? "",
      locationAirport: data.locationAirport ? Number(data.locationAirport.value) : undefined,
      customLocation: data.customLocation,
      description: data.description,
      addons: data.addons.map(addon => addon.value),
      screenerNotes: data.screenerNotes,
      rejectionReason: data.rejectionReason,
      action: data.action as ("edit" | "accept" | "reject"),
    };

    const response = await submission(payload);

    if (response.fieldErrors) {
      Object.entries(response.fieldErrors).forEach(([field, message]) => {
        if (field) {
          setError(field as keyof SubmissionFormInputs, {
            type: "server",
            message: message as string,
          });
        }
      });
      return;
    }

    if (!response.success) {
      setError("root", { type: "server", message: response.message });
      return;
    }
  };

  const [fullscreen, setFullscreen] = useState(false);
  const [attributionModal, setAttributionModal] = useState<boolean>(false);
  const [airlineInfo, setAirlineInfo] = useState<null | {
    name: string;
    iata: string;
    icao: string;
    callsign: string;
  }>(null);

  const locationType = useWatch({
    control,
    name: "locationType",
  });

  const action = useWatch({
    control,
    name: "action",
  });

  useEffect(() => {
    const fetch = async () => {
      const dataFetch: pgFullPicture = (
        await axios.get("/api/v1/pictures/fetch", {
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
      reset({
        description: dataFetch.description,
        aircraft: {
          value: dataFetch.aircraft_id ? dataFetch.aircraft_id.toString() : dataFetch.aircraft_name,
          label: dataFetch.aircraft_name,
        },
        aircraftReg: dataFetch.aircraft_registration,
        locationType: {
          value: dataFetch.location_prefix,
          label: locationTypeConverter(dataFetch.location_prefix),
        },
        locationAirport: dataFetch.location_airport_id
          ? {
              value: dataFetch.location_airport_id.toString(),
              label: `${dataFetch.location_airport_icao} - ${dataFetch.location_airport_name}`,
            }
          : null,
        customLocation: dataFetch.location_string ?? "",
        addons: dataFetch.addons.map(a => ({
          value: a.id ? a.id.toString() : a.name,
          label: a.name,
        })),
        departure: dataFetch.departure_airport_id
          ? {
              value: dataFetch.departure_airport_id.toString(),
              label: `${dataFetch.departure_airport_icao} - ${dataFetch.departure_airport_name}`,
            }
          : null,
        arrival: dataFetch.arrival_airport_id
          ? {
              value: dataFetch.arrival_airport_id.toString(),
              label: `${dataFetch.arrival_airport_icao} - ${dataFetch.arrival_airport_name}`,
            }
          : null,
        blockTime: dataFetch.flight_time?.toString().padStart(4, "0") ?? "",
        airline: dataFetch.airline_name
          ? { value: dataFetch.airline_id ? dataFetch.airline_id.toString() : dataFetch.airline_name, label: dataFetch.airline_name }
          : null,
        callsign: dataFetch.callsign,
        flightNumber: dataFetch.flight_number ?? "",
        screenerNotes: dataFetch.notes ?? "",
      });
      if(!dataFetch.aircraft_id) {
        setError("aircraft", {
          type: "manual",
          message: dataFetch.aircraft_name,
        });
      }
      if(!dataFetch.airline_id && dataFetch.airline_name) {
        setError("airline", {
          type: "manual",
          message: dataFetch.airline_name,
        });
      }
      dataFetch.addons.map((addon, index) => {
        if(!addon.id) {
          setError(`addons.${index}`, {
            type: "manual",
            message: addon.name,
          });
        }
      });
      setLoading(false);
    };
    
    fetch();
  }, [id, reset, setError]);

  useEffect(() => {
    if (!data) return;

    if (!data.airline_id) return;
    axios.get(`/api/v1/data/airline/${data.airline_id}`).then((response) => {
      const airline = response.data;
      setAirlineInfo(airline);
    });
  }, [data]);

  const loadAirportOptions = (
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

  const loadAircraftOptions = (
    inputValue: string,
    callback: (options: { value: string; label: string }) => void,
  ) => {
    axios
      .get("/api/v1/data/aircraft", {
        params: {
          q: inputValue,
          flightsim_id: data?.flightsim_id,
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
          flightsim_id: data?.flightsim_id,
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
    <>
      {!loading && data && (
        <>
          <Modal isOpen={attributionModal} setIsOpen={setAttributionModal}>
            <h2>Share preview</h2>
            <div className="w-full lg:w-[80%] mx-auto mb-4 mt-6">
              <ImageDisplay
                image={data.image}
                alt={`${data.aircraft_registration || data.aircraft_code} ${locationTypeConverter(data.location_prefix)} ${data.location_airport_icao ?? data.location_string}, screenshot by ${data.user_username}`}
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
            <Button
              text="Ok"
              icon={faCheck}
              onClick={() => setAttributionModal(false)}
              variant="blue"
              className="mt-4"
            />
          </Modal>
          <PictureFullscreen
            fullscreen={fullscreen}
            setFullscreen={setFullscreen}
            image={data.image}
            alt={`${locationTypeConverter(data.location_prefix)} ${data.location_airport_icao ? data.location_airport_name + " (" + data.location_airport_icao + ")" : data.location_string}`}
            aspectRatio={data.aspect_ratio}
            previewHash={previewHash}
            noRounded
          />
        </>
      )}
      <BlockElement
        id={id.toString()}
      >
        {!loading && data ? (
          <>
            <div>
              <form
                onSubmit={handleSubmit(onSubmit)}
              >
                <ImageDisplay
                  image={data.image}
                  alt={`${data.aircraft_registration || data.aircraft_code} ${locationTypeConverter(data.location_prefix)} ${data.location_airport_icao ?? data.location_string}, screenshot by ${data.user_username}`}
                  aspectRatio={data.aspect_ratio}
                  previewHash={previewHash}
                  onClick={() => setFullscreen(true)}
                  noRounded
                />
                <input type="hidden" name="pictureId" value={data.id} />
                <div className="px-6 pt-6">
                  <div className="flex flex-col sm:flex-row">
                    <Link
                      href={`/member/${data.user_username}`}
                      className="flex flex-row group"
                    >
                      <div className="mr-4">
                        <div className="relative w-12.5 h-12.5 border border-sp-gray-200 dark:border-sp-gray-600 rounded-full">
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
                        <span className="text-sp-gray-500 dark:text-sp-gray-400 text-sm block whitespace-nowrap">
                          {displayDate(new Date(data.created_at))}
                        </span>
                      </div>
                    </Link>
                  </div>
                </div>
                <div className="p-6">
                  <div className="flex flex-col flex-1 gap-4">
                    <div className="flex flex-row w-full justify-end gap-4">
                      <div
                        className="flex items-center cursor-pointer group gap-1"
                        onClick={() => {
                          navigator.clipboard.writeText(data.id.toString());
                        }}
                      >
                        <RoundedButton icon={faCopy} />
                        <span className="leading-10 text-sp-gray-500 dark:text-sp-gray-400 select-none px-1 text-sm">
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
                        <span className="leading-10 text-sp-gray-500 dark:text-sp-gray-400 select-none px-1 text-sm">
                          Share
                        </span>
                      </div>
                    </div>
                    <span className="font-bold">{data.flightsim_name}</span>
                    <Textarea
                      label="Description"
                      icon={faPuzzlePiece}
                      placeholder="Description"
                      rows={5}
                      id="description"
                      {...register("description",
                        {
                          maxLength: 1000,
                        }
                      )}
                      maxLength={1000}
                    ></Textarea>
                    <FormGroup title="Aircraft" className="flex flex-col sm:flex-row gap-4 p-4">
                      <div className="flex-2 min-w-0">
                        <Controller
                          name="aircraft"
                          control={control}
                          rules={{
                            required: "Aircraft is required",
                          }}
                          render={({ field }) => 
                            <ThemedReactAsyncSelect
                              label="Aircraft"
                              required
                              id="aircraftSelect"
                              cacheOptions
                              loadOptions={loadAircraftOptions}
                              defaultOptions
                              icon={faPlane}
                              name="aircraft"
                              value={field.value}
                              onChange={(option) => {
                                field.onChange(option);
                                clearErrors("aircraft");
                              }}
                              placeholder="Toliss A321"
                              message={errors?.aircraft?.message}
                            />
                          }
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <Controller
                          name="aircraftReg"
                          control={control}
                          render={({ field }) => 
                            <Input
                              label="Aircraft reg"
                              icon={faPlane}
                              type="text"
                              placeholder="OH-LZG"
                              id="aircraftReg"
                              value={field.value}
                              onChange={(e) => {
                                field.onChange(e.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase());
                              }}
                              maxLength={10}
                              message={errors?.aircraftReg?.message}
                            />
                          }
                        />
                      </div>
                    </FormGroup>
                    <FormGroup title="Setup" className="flex flex-col gap-4 p-4">
                      <div className={twMerge(clsx("flex flex-col sm:flex-row", locationType && "gap-4"))}>
                        <div className="flex-1 min-w-0">
                          <Controller
                            name="locationType"
                            control={control}
                            rules={{
                              required: "Location type is required",
                            }}
                            render={({ field }) => 
                              <ThemedReactSelect
                                label="Location type"
                                required
                                id="locationType"
                                options={locationTypes}
                                icon={faLocationDot}
                                name="locationType"
                                value={field.value}
                                onChange={async (option) => {
                                  field.onChange(option);
                                  // Small delay to let the value update
                                  setTimeout(() => {
                                    trigger("locationAirport");
                                    trigger("customLocation");
                                  }, 0);
                                }}
                                placeholder="Cruising above"
                                message={errors?.locationType?.message}
                              />
                            }
                          />
                        </div>
                        <div className={twMerge(clsx("flex-1 min-w-0", (locationType && locationType.value != "cruise") ? "block" : "hidden"))}>
                          <Controller
                            name="locationAirport"
                            control={control}
                              rules={{
                                validate: (value) => {
                                  const currentLocationType = getValues("locationType");
                                  if (currentLocationType?.value && currentLocationType.value !== "cruise" && !value) {
                                    return "Location airport is required";
                                  }
                                  return true;
                                }
                              }}
                            render={({ field }) => 
                              <ThemedReactAsyncSelect
                                label="Location ICAO"
                                required
                                id="locationAirportselect"
                                cacheOptions
                                loadOptions={loadAirportOptions}
                                defaultOptions
                                icon={faLocationDot}
                                name="locationAirport"
                                placeholder="EFHK - Helsinki Vantaa Airport"
                                value={field.value}
                                onChange={(option) => field.onChange(option)}
                                message={errors?.locationAirport?.message}
                              />
                            }
                          />
                        </div>
                        <div className={twMerge(clsx("flex-1 min-w-0", (locationType && locationType.value == "cruise") ? "block" : "hidden"))}>
                          <Input
                            label="Custom location"
                            icon={faLocationDot}
                            type="text"
                            placeholder="Finland"
                            id="CustomLocation"
                            {...register("customLocation", {
                              validate: (value) => {
                                const currentLocationType = getValues("locationType");
                                if (currentLocationType?.value === "cruise" && !value) {
                                  return "Custom location is required";
                                }
                                return true;
                              }
                            })}
                            maxLength={100}
                            message={errors?.customLocation?.message}
                          />
                        </div>
                        {!locationType && <div className="flex-1 min-w-0"></div>}
                      </div>
                      {fields.map((field, index) => (
                        <div className="flex gap-4" key={field.id}>
                          <div className="grow">
                            <Controller
                              control={control}
                              name={`addons.${index}`}
                              render={({ field }) => (
                                <ThemedReactAsyncSelect
                                  {...field}
                                  label="Addons"
                                  cacheOptions
                                  loadOptions={loadAddonsOptions}
                                  defaultOptions
                                  icon={faPuzzlePiece}
                                  placeholder="addon"
                                  message={errors.addons?.[index]?.message}
                                  onChange={(option) => {
                                    field.onChange(option);
                                    clearErrors(`addons.${index}`);
                                  }}
                                />
                              )}
                            />
                          </div>

                          <RoundedButton
                            icon={faXmark}
                            onClick={() => remove(index)}
                            className="mt-8"
                          />
                        </div>
                      ))}
                      <ThemedReactAsyncSelect
                        cacheOptions
                        loadOptions={loadAddonsOptions}
                        defaultOptions
                        icon={faPuzzlePiece}
                        placeholder="New addon"
                        onChange={(selected) => {
                          if (!selected) return
                          append(selected)
                        }}
                      />
                    </FormGroup>
                    <FormGroup title="Route" className="flex flex-col gap-4 p-4">
                      <div className="flex flex-col sm:flex-row gap-4">
                        <div className="flex-1 min-w-0">
                          <Controller
                            name="departure"
                            control={control}
                            render={({ field }) => 
                              <ThemedReactAsyncSelect
                                label="Departure"
                                id="departureSelect"
                                cacheOptions
                                loadOptions={loadAirportOptions}
                                defaultOptions
                                icon={faPlaneDeparture}
                                name="departure"
                                value={field.value}
                                onChange={(option) => field.onChange(option)}
                                placeholder="EFHK - Helsinki Vantaa Airport"
                                message={errors?.departure?.message}
                                isClearable
                              />
                            }
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <Controller
                            name="arrival"
                            control={control}
                            render={({ field }) => 
                              <ThemedReactAsyncSelect
                                label="Arrival"
                                id="arrivalSelect"
                                cacheOptions
                                loadOptions={loadAirportOptions}
                                defaultOptions
                                icon={faPlaneArrival}
                                name="arrival"
                                value={field.value}
                                onChange={(option) => field.onChange(option)}
                                placeholder="EFRO - Rovaniemi Airport"
                                className="flex-1"
                                message={errors?.arrival?.message}
                                isClearable
                              />
                            }
                          />
                        </div>
                      </div>
                      <Controller
                        name="blockTime"
                        control={control}
                        render={({ field }) => 
                          <Input
                            label="Block time"
                            icon={faClock}
                            type="text"
                            placeholder="0000"
                            id="blockTime"
                            value={field.value}
                            onChange={(e) => {
                              field.onChange(e.target.value.replace(/[^0-9]/g, ""));
                            }}
                            maxLength={4}
                            message={errors?.blockTime?.message}
                            onBlur={(e) => {
                              field.onChange(!e.target.value.replace(/[^0-9]/g, "")
                                  ? ""
                                  : e.target.value.replace(/[^0-9]/g, "").padStart(4, "0"))
                            }}
                          />
                        }
                      />
                    </FormGroup>
                    <FormGroup title="Airline" className="flex flex-col gap-4 p-4">
                      <Controller
                        name="airline"
                        control={control}
                        render={({ field }) => 
                          <ThemedReactAsyncSelect
                            label="Airline"
                            id="airlineSelect"
                            cacheOptions
                            loadOptions={loadAirlineOptions}
                            defaultOptions
                            icon={faBuilding}
                            name="airline"
                            value={field.value}
                            onChange={(option) => {
                              field.onChange(option);
                              clearErrors("airline");
                              if (option.value) {
                                axios
                                  .get(`/api/v1/data/airline/${option.value}`)
                                  .then((response) => {
                                    const airline = response.data;
                                    setAirlineInfo(airline);
                                  });
                              } else {
                                setAirlineInfo(null); // or whatever the default value should be
                              }
                            }}
                            placeholder="Finnair"
                            message={errors?.airline?.message}
                            isClearable
                          />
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
                    <div className="flex flex-row gap-4">
                      <div className="flex-1 min-w-0">
                        <Controller
                          name="callsign"
                          control={control}
                          render={({ field }) => 
                            <Input
                              label="Callsign"
                              icon={faWalkieTalkie}
                              type="text"
                              placeholder="FIN1ZR"
                              value={field.value}
                              onChange={(e) => {
                                field.onChange(e.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase());
                              }}
                              id="callsign"
                              maxLength={10}
                              message={errors?.callsign?.message}
                            />
                          }
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <Controller
                          name="flightNumber"
                          control={control}
                          render={({ field }) => 
                            <Input
                              label="Flight number"
                              icon={faHashtag}
                              type="text"
                              placeholder="AY545"
                              id="flightNumber"
                              value={field.value}
                              onChange={(e) => {
                                field.onChange(e.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase());
                              }}
                              maxLength={8}
                              message={errors?.flightNumber?.message}
                            />
                          }
                        />
                      </div>
                    </div>
                    </FormGroup>
                    <FormGroup title="Moderation" className="flex flex-col gap-4 p-4">
                      <Textarea
                        label="Screener notes"
                        icon={faNoteSticky}
                        placeholder="Notes"
                        rows={3}
                        id="notes"
                        name="screenerNotes"
                        maxLength={1000}
                        message={errors.screenerNotes?.message}
                        defaultValue={data.notes}
                      ></Textarea>
                      <Select
                        label="Action"
                        id="action"
                        {...register("action", {
                          required: "Action is required",
                          onChange: (e) => {
                            if(e.target.value == "reject") {
                              setError("rejectionReason", { message: "Rejection reason is required" });
                            }
                          },
                        })}
                      >
                        <option value="edit">Save updates</option>
                        <option value="reject">Reject</option>
                        <option value="accept">Accept</option>
                      </Select>
                      <div
                        className={`${action !== "reject" && "hidden"}`}
                      >
                        <Textarea
                          label="Rejection reason"
                          icon={faComment}
                          placeholder="Not centered..."
                          rows={3}
                          id="rejectionReason"
                          {...register("rejectionReason")}
                          maxLength={800}
                          message={errors.rejectionReason?.message}
                          withCount
                        ></Textarea>
                      </div>
                      { (!isSubmitSuccessful || action == "edit") &&
                        <Button
                          icon={faCheck}
                          text={isSubmitting ? "Submitting..." : "Submit"}
                          className="flex-1"
                          variant="blue"
                          submit
                          disabled={isSubmitting}
                        />
                      }
                    </FormGroup>
                  </div>
                  { errors.root && <FormMessage>{errors.root.message}</FormMessage> }
                </div>
              </form>
            </div>
          </>
        ) : (
          <PictureSkeleton />
        )}
      </BlockElement>
    </>
  );
}
