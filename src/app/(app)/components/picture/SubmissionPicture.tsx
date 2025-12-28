"use client";

import ImageDisplay from "./ImageDisplay";
import Image from "next/image";
import Link from "next/link";
import {
  ChangeEvent,
  FocusEvent,
  useEffect,
  useState,
} from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faLocationDot,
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
import ThemedReactSelect from "@/app/components/ThemedReactSelect";
import locationPrefixOptionsArray from "@/lib/locationPrefixOptionsArray";
import Input from "@/app/components/Input";
import ThemedReactAsyncSelect from "@/app/components/ThemedReactAsyncSelect";
import Textarea from "@/app/components/Textarea";
import { Button } from "@/app/components/Button";
import submission, { SubmissionFormInputs, SubmissionPayload } from "@/app/actions/moderation/submission";
import { pgFullUnpublishedPicture } from "@/app/types/data/pgPicture";
import { pfpWithPreview } from "@/lib/profileImages";
import { displayDate } from "@/lib/displayDate";
import { RoundedButton } from "@/app/components/RoundedButton";
import WarningBlock from "@/app/components/WarningBlock";
import axios from "axios";
import Checkbox from "@/app/components/Checkbox";
import Select from "@/app/components/Select";
import FormMessage from "@/app/components/FormMessage";
import ImageFullscreen from "./ImageFullscreen";
import Modal from "@/app/components/Modal";
import ShareLinkComponent from "@/app/components/ShareLinkComponent";
import BlockElement from "@/app/components/BlockElement";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { twMerge } from "tailwind-merge";
import clsx from "clsx";
import FormGroup from "@/app/components/FormGroup";

/**
 * Submission picture component is used on the submissions page, where screeners review pictures as submissions
 *
 * @param param0
 * @returns
 */

export default function SubmissionPictureView({
  id,
}: {
  id: number;
}) {
  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<pgFullUnpublishedPicture | null>(null);
  const [previewHash, setPreviewHash] = useState<string>("");

  const { register, trigger, handleSubmit, getValues, watch, control, formState: { errors } } = useForm<SubmissionFormInputs>({
    defaultValues: {
      
    }
  });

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
  };

  const [fullscreen, setFullscreen] = useState(false);
  const [attributionModal, setAttributionModal] = useState<boolean>(false);
  const [airlineInfo, setAirlineInfo] = useState<null | {
    name: string;
    iata: string;
    icao: string;
    callsign: string;
  }>(null);
  const locationType = watch("locationType");
  const action = watch("action");

  useEffect(() => {
    const fetch = async () => {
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
            <Button
              text="Ok"
              icon={faCheck}
              onClick={() => setAttributionModal(false)}
              variant="blue"
              className="mt-4"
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
      <BlockElement
        id={id.toString()}
        className={"mb-4 pt-4"}
      >
        {!loading && data ? (
          <>
            <div>
              <form
                onSubmit={handleSubmit(onSubmit)}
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
                      <span>{data.flightsim_name}</span>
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
                        defaultValue={data.description}
                      ></Textarea>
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
                                  options={locationPrefixOptionsArray}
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
                      </FormGroup>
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
                      <div className="flex flex-row py-1">
                        <div className="flex flex-col w-4 mr-4 items-center">
                          <FontAwesomeIcon
                            icon={faPlane}
                            className="text-sp-gray-500 dark:text-sp-gray-400 mt-1"
                          />
                        </div>
                        <div className="flex flex-col grow">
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
                                onChange={(option) => field.onChange(option)}
                                placeholder="Toliss A321"
                                message={errors?.aircraft?.message}
                              />
                            }
                          />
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
                      </div>
                      <div className="flex flex-row py-1">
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
                    <div className="flex flex-row py-1">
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
                                  onChange={(value) => field.onChange(value)}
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
                        placeholder="new addon"
                        onChange={(selected) => {
                          if (!selected) return
                          append(selected)
                        }}
                      />
                    </div>
                    <div className="flex flex-row py-1">
                      <div className="flex flex-col w-4 mr-4 items-center">
                        <FontAwesomeIcon
                          icon={faCopyright}
                          className="text-sp-gray-500 dark:text-sp-gray-400 mt-1"
                        />
                      </div>
                      <div className="flex flex-col">
                        <span>
                          {data.usage_outside
                            ? "CC BY-ND 4.0"
                            : "All Rights Reserved"}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-row py-1">
                      <div className="flex flex-col w-4 mr-4 items-center">
                        <FontAwesomeIcon
                          icon={faCheck}
                          className="text-sp-gray-500 dark:text-sp-gray-400 mt-1"
                        />
                      </div>
                      <div className="flex flex-col grow">
                        <label className="block mb-2">Moderation</label>
                        <Textarea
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
                          })}
                        >
                          <option value="save">Save updates</option>
                          <option value="reject">Reject</option>
                          <option value="accept">Accept</option>
                        </Select>
                        <div
                          className={`${action !== "reject" && "hidden"}`}
                        >
                          <Textarea
                            icon={faComment}
                            placeholder="Rejection message"
                            rows={3}
                            id="rejectionReason"
                            {...register("rejectionReason")}
                            maxLength={800}
                            message={errors.rejectionReason?.message}
                            withCount
                          ></Textarea>
                        </div>
                        <Button
                          icon={faCheck}
                          text="Submit"
                          className="flex-1"
                          variant="blue"
                          submit
                        />
                      { errors.root && <FormMessage>{errors.root.message}</FormMessage> }
                    </div>
                  </div>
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
