"use client";

import {
  useState,
  createContext,
  Dispatch,
  SetStateAction,
  useEffect,
  useRef,
  RefObject,
} from "react";
import MetadataPart from "./(formParts)/Metadata";
import UploadPart from "./(formParts)/Upload";
import {
  faAngleLeft,
  faAngleRight,
  faCheck,
  faCrop,
  faMinus,
  faPlus,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { Button } from "@/app/components/Button";
import { uploadPicture, UploadPictureFormInputs, UploadPicturePayload } from "@/app/actions/picture/manage/uploadPicture";
import uploadLimit from "@/app/actions/picture/manage/uploadLimit";
import Select from "@/app/components/Select";
import Slider from "@/app/components/Slider";
import { ThemedLink } from "@/app/components/ThemedLink";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useRouter } from "next/navigation";
import { LoadingAnimationCircle } from "@/app/components/LoadingAnimation";
import BlockElement from "@/app/components/BlockElement";
import uploadImageToS3 from "@/lib/imageProcessing/uploadImageToS3";
import { Area } from "react-easy-crop";
import { Control, FieldErrors, useForm, UseFormGetValues, UseFormRegister, UseFormSetValue, UseFormWatch } from "react-hook-form";

export const UploadContext = createContext<{
  step: number;
  setStep: Dispatch<SetStateAction<number>>;
  ratio: number;
  setRatio: Dispatch<SetStateAction<number>>;
  zoom: number;
  setZoom: Dispatch<SetStateAction<number>>;
  crop: { x: number; y: number };
  setCrop: Dispatch<SetStateAction<{ x: number; y: number }>>;
  previewURL: string;
  setPreviewURL: Dispatch<SetStateAction<string>>;
  croppedAreaPixels: Area;
  setCroppedAreaPixels: Dispatch<SetStateAction<Area>>;
  acceptedFile: File | null;
  setAcceptedFile: Dispatch<SetStateAction<File | null>>;
  control: Control<UploadPictureFormInputs, any, UploadPictureFormInputs> | null; // eslint-disable-line @typescript-eslint/no-explicit-any
  watch: UseFormWatch<UploadPictureFormInputs> | null;
  register: UseFormRegister<UploadPictureFormInputs> | null;
  setValue: UseFormSetValue<UploadPictureFormInputs> | null;
  getValues: UseFormGetValues<UploadPictureFormInputs> | null;
  errors: FieldErrors<UploadPictureFormInputs> | null;
  inputRef: RefObject<HTMLInputElement | null> | null;
}>({
  step: 1,
  setStep: () => {},
  ratio: 3 / 2,
  setRatio: () => {},
  zoom: 1,
  setZoom: () => {},
  crop: { x: 0, y: 0 },
  setCrop: () => {},
  previewURL: "",
  setPreviewURL: () => {},
  croppedAreaPixels: {
    width: 0,
    height: 0,
    x: 0,
    y: 0,
  },
  setCroppedAreaPixels: () => {},
  acceptedFile: null,
  setAcceptedFile: () => {},
  control: null,
  watch: null,
  register: null,
  setValue: null,
  getValues: null,
  errors: null,
  inputRef: null,
});

export default function UploadForm() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [current, setCurrent] = useState<number>(0);
  const [limit, setLimit] = useState<number>(0);
  const [zoom, setZoom] = useState<number>(1);
  const [crop, setCrop] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    const fetch = async () => {
      const result = await uploadLimit();
      setCurrent(result.current);
      setLimit(result.limit);
    };

    fetch();
  }, []);

  const [acceptedFile, setAcceptedFile] = useState<File | null>(null);

  const [uploadStateDescription, setUploadStateDescription] = useState("");

  const router = useRouter();

  const { register, handleSubmit, control, setError, watch, setValue, getValues, formState: { isSubmitting, errors } } = useForm<UploadPictureFormInputs>({
    mode: "onChange",
    defaultValues: {
      flightsim: null,
      aircraft: null,
      locationType: null,
      license: "",
    }
  });

  const onSubmit = async (data: UploadPictureFormInputs) => {
    const payload: UploadPicturePayload = {
      imageUuid: "",
      flightsim: Number(data.flightsim?.value),
      aircraft: data.aircraft?.value.startsWith("Custom: ") ? data.aircraft.value : Number(data.aircraft?.value),
      aircraftReg: data.aircraftReg,
      departure: data.departure ? Number(data.departure.value) : undefined,
      arrival: data.arrival ? Number(data.arrival.value) : undefined,
      airline: data.airline?.value.startsWith("Custom: ") ? data.airline.value : Number(),
      flightNumber: data.flightNumber,
      callsign: data.callsign,
      flightTime: data.flightTime,
      locationType: data.locationType?.value ?? "",
      locationAirport: data.locationAirport ? Number(data.locationAirport.value) : undefined,
      customLocation: data.customLocation ?? undefined,
      addons: data.addons.map(addon => addon.value),
      description: data.description,
      license: data.license as ("CC BY-ND 4.0" | "All Rights Reserved"),
      crop: croppedAreaPixels,
      ratio: ratio,
    }
    console.log(payload);
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
    setUploadStateDescription("Initializing upload");
    if (!acceptedFile) {
      setError("image", { type: "manual", message: "Error initializing picture upload." })
      setUploadStateDescription("");
      return;
    }
    try {
      payload.imageUuid = await uploadImageToS3(
        acceptedFile, 
        "Error uploading picture"
      );
    } catch (error) {
      setError("image", { 
        type: "server", 
        message: error instanceof Error ? error.message : "Error uploading picture" 
      });
      return;
    }

    setUploadStateDescription("Uploading metadata.");

    const response = await uploadPicture(payload);

    if (response.fieldErrors) {
      Object.entries(response.fieldErrors).forEach(([field, message]) => {
        if (field) {
          setError(field as keyof UploadPictureFormInputs, {
            type: "server",
            message: message as string,
          });
        }
      });
      return;
    }
  
    if(!response.success) {
      setError("root", { type: "server", message: response.message });
      return;
    }

    setUploadStateDescription("Ready!");
    router.push("/picture/preview/" + response.data?.previewUuid);
  };

  /**
   * Steps:
   * 1 - User must upload an image
   * 2 - User must crop and image and go to the next step
   * 3 - Metadata not entered yet
   * 4 - Metadata entered, picture can be submitted
   */
  const [step, setStep] = useState<number>(1); // on which step the user currently is, hint: steps are explained above
  const [previewURL, setPreviewURL] = useState("");

  const [ratio, setRatio] = useState<number>(16 / 9);

  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area>(
    {
      width: 0,
      height: 0,
      x: 0,
      y: 0,
    },
  );

  return (
    <UploadContext.Provider
      value={{
        step,
        setStep,
        ratio,
        setRatio,
        zoom,
        setZoom,
        crop,
        setCrop,
        previewURL,
        setPreviewURL,
        croppedAreaPixels,
        setCroppedAreaPixels,
        acceptedFile,
        setAcceptedFile,
        control,
        watch,
        register,
        setValue,
        getValues,
        errors,
        inputRef,
      }}
    >
      <BlockElement className="grow flex flex-col relative">
        <div
          className={`${isSubmitting ? "block" : "hidden"} rounded-xl absolute left-0 top-0 right-0 bottom-0 bg-sp-gray-200/75 dark:bg-sp-gray-600/75 z-10 flex flex-col gap-4 items-center justify-center`}
        >
          <LoadingAnimationCircle />
          <span>{uploadStateDescription}</span>
        </div>
        <form
          onSubmit={handleSubmit(onSubmit)}
        >
          <div className="grow">
            <div className={step === 1 || step === 2 ? "block" : "hidden"}>
              <UploadPart />
            </div>
            <div className={step === 3 || step === 4 ? "block" : "hidden"}>
              <MetadataPart />
            </div>
            <div
              className={`${step === 5 ? "block" : "hidden"} my-24 flex flex-col gap-16 items-center`}
            >
              <LoadingAnimationCircle />
              <p>Success! Redirecting to your picture...</p>
            </div>
          </div>
          <div className="flex justify-end items-center p-4 gap-4">
            {step === 1 && (
              <div className="w-full flex flex-col">
                <progress
                  value={limit !== 0 ? current / limit : 0}
                  className="
                    max-w-64 h-3 rounded-full bg-sp-gray-300
                    [&::-webkit-progress-bar]:rounded-full
                    [&::-webkit-progress-value]:rounded-full
                    [&::-webkit-progress-bar]:bg-transparent
                    [&::-webkit-progress-value]:bg-sp-blue-400
                    [&::-moz-progress-bar]:rounded-full
                    [&::-moz-progress-bar]:bg-sp-blue-400
                  "
                ></progress>
                <span>
                  {current}&#47;{limit} pictures in the queue
                </span>
              </div>
            )}
            {step === 2 && (
              <div className="flex grow items-center gap-4">
                <div className="hidden lg:block">
                  <Button
                    icon={faCrop}
                    text="3/2"
                    variant={ratio == 3 / 2 ? "green" : "neutral"}
                    className={`inline-block mr-2 ${ratio == 3 / 2 && "font-bold"}`}
                    onClick={() => setRatio(3 / 2)}
                  />
                  <Button
                    icon={faCrop}
                    text="16/10"
                    variant={ratio == 16 / 10 ? "green" : "neutral"}
                    className={`inline-block mr-2 ${ratio == 16 / 10 && "font-bold"}`}
                    onClick={() => setRatio(16 / 10)}
                  />
                  <Button
                    icon={faCrop}
                    text="16/9"
                    variant={ratio == 16 / 9 ? "green" : "neutral"}
                    className={`inline-block mr-2 ${ratio == 16 / 9 && "font-bold"}`}
                    onClick={() => setRatio(16 / 9)}
                  />
                  <Button
                    icon={faCrop}
                    text="21/9"
                    variant={ratio == 64 / 27 ? "green" : "neutral"}
                    className={`inline-block ${ratio == 64 / 27 && "font-bold"}`}
                    onClick={() => setRatio(64 / 27)}
                  />
                </div>
                <div className="block lg:hidden">
                  <Select
                    value={(() => {
                      if (ratio == 3 / 2) return "3/2";
                      else if (ratio == 16 / 10) return "16/10";
                      else if (ratio == 16 / 9) return "16/9";
                      else if (ratio == 64 / 27) return "21/9";
                      else return "";
                    })()}
                    onChange={(e) => {
                      switch (e.target.value) {
                        case "3/2":
                          setRatio(3 / 2);
                          break;
                        case "16/10":
                          setRatio(16 / 10);
                          break;
                        case "16/9":
                          setRatio(16 / 9);
                          break;
                        case "21/9":
                          setRatio(64 / 27);
                          break;
                      }
                    }}
                    className="w-24"
                  >
                    <option value="3/2">3/2</option>
                    <option value="16/10">16/10</option>
                    <option value="16/9">16/9</option>
                    <option value="21/9">21/9</option>
                  </Select>
                </div>
              </div>
            )}
            {step === 2 && (
              <Button
                icon={faXmark}
                text="Cancel"
                className="inline-block"
                onClick={() => {
                  setStep(1);
                  if (inputRef.current) inputRef.current.value = "";
                }}
              />
            )}
            {step === 2 && (
              <Button
                icon={faAngleRight}
                text="Next"
                variant="blue"
                className="text-white inline-block"
                onClick={() => setStep(step + 1)}
              />
            )}
            {(step === 3 || step === 4) && (
              <>
                {!isSubmitting && (
                  <Button
                    icon={faAngleLeft}
                    text="Back"
                    className="inline-block"
                    onClick={() => setStep(2)}
                  />
                )}
                <Button
                  icon={faCheck}
                  text={isSubmitting ? "Submitting..." : "Submit"}
                  variant="blue"
                  className="text-white inline-block"
                  submit
                  disabled={isSubmitting}
                />
              </>
            )}
          </div>
          {step === 2 && (
            <div className="flex gap-4 p-4">
              <FontAwesomeIcon
                icon={faMinus}
                className="text-sp-gray-500 dark:text-sp-gray-400"
              />
              <Slider
                min={100}
                max={300}
                value={zoom * 100}
                onChange={(value: number) => {
                  setZoom(value / 100);
                }}
              />
              <FontAwesomeIcon icon={faPlus} className="text-sp-gray-500 dark:text-sp-gray-400" />
              <ThemedLink
                href="/blog/perfect-screenshots#cropping"
                isExternal
                className="-mt-1.5 font-bold ml-2"
              >
                How do I crop?
              </ThemedLink>
            </div>
          )}
        </form>
      </BlockElement>
    </UploadContext.Provider>
  );
}
