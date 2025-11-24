"use client";

import {
  useState,
  createContext,
  Dispatch,
  SetStateAction,
  useEffect,
  useActionState,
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
import { StyledButton } from "@/app/components/styledComponents/StyledButton";
import { uploadPicture } from "@/app/actions/picture/manage/uploadPicture";
import { UploadPictureData } from "@/app/types/forms/upload";
import uploadLimit from "@/app/actions/picture/manage/uploadLimit";
import { requestPresignedUrl } from "@/app/actions/user/requestPresignedUrl";
import resetFields from "@/lib/resetFields";
import handleSubmit from "@/lib/submitWrapper";
import StyledSelect from "@/app/components/styledComponents/StyledSelect";
import Slider from "@/app/components/styledComponents/Slider";
import { StyledLink } from "@/app/components/styledComponents/StyledLink";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useRouter } from "next/navigation";
import { LoadingAnimationCircle } from "@/app/components/LoadingAnimation";

const initialState: UploadPictureData = {
  picture: "",
  flightsim: "",
  aircraft: "",
  aircraftReg: "",
  airlineType: "",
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
  preview_uuid: "",
  message: "",
};

type CroppedAreaPixels = {
  width: number;
  height: number;
  x: number;
  y: number;
};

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
  croppedAreaPixels: CroppedAreaPixels;
  setCroppedAreaPixels: Dispatch<SetStateAction<CroppedAreaPixels>>;
  acceptedFile: File | null;
  setAcceptedFile: Dispatch<SetStateAction<File | null>>;
  state: UploadPictureData;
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
  state: initialState,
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

  const uploadPictureHandler = async (
    prevState: UploadPictureData,
    formData: FormData,
  ): Promise<UploadPictureData> => {
    setUploadStateDescription("Initializing upload");
    const newState = resetFields(prevState);
    if (!acceptedFile) {
      newState.picture = "Error initializing picture upload.";
      setUploadStateDescription("");
      return { ...newState };
    }
    const presignedUrl: {
      uuid: string | null;
      presignedUrl: string | null;
      fields: string | null;
    } = JSON.parse(await requestPresignedUrl("picture", acceptedFile.type));
    if (
      !presignedUrl.uuid ||
      !presignedUrl.presignedUrl ||
      !presignedUrl.fields
    ) {
      newState.picture = "Error initializing picture upload.";
      setUploadStateDescription("");
      return { ...newState };
    }

    const fields = JSON.parse(presignedUrl.fields) as Record<string, string>;
    const uploadFormData = new FormData();
    for (const [key, value] of Object.entries(fields)) {
      uploadFormData.append(key, value);
    }
    uploadFormData.append("file", acceptedFile); // Ensure 'file' matches the field name expected by S3

    setUploadStateDescription("Uploading the image.");
    const upload = await fetch(presignedUrl.presignedUrl, {
      method: "POST",
      body: uploadFormData,
    });
    if (!upload.ok) {
      newState.picture = "Error uploading the picture.";
      setUploadStateDescription("");
      return { ...newState };
    }

    setUploadStateDescription("Uploading metadata.");

    formData.delete("file"); // remove image so that we don't get error 413

    const res = await uploadPicture(prevState, formData, presignedUrl.uuid);

    setUploadStateDescription("Ready!");

    return res;
  };

  const [state, formAction, isPending] = useActionState(
    uploadPictureHandler,
    initialState,
  );

  /**
   * Steps:
   * 1 - User must upload an image
   * 2 - User must crop and image and go to the next step
   * 3 - Metadata not entered yet
   * 4 - Metadata entered, picture can be submitted
   * 5 - Picture submitted, success
   */
  const [step, setStep] = useState<number>(1); // on which step the user currently is, hint: steps are explained above
  const [previewURL, setPreviewURL] = useState("");

  const [ratio, setRatio] = useState<number>(16 / 9);

  const [croppedAreaPixels, setCroppedAreaPixels] = useState<CroppedAreaPixels>(
    {
      width: 0,
      height: 0,
      x: 0,
      y: 0,
    },
  );

  const router = useRouter();

  useEffect(() => {
    if (step === 5) router.push("/picture/preview/" + state.preview_uuid);
  }, [step, router, state.preview_uuid]);

  useEffect(() => {
    if (isPending)
      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
  }, [isPending]);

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
        state,
        inputRef,
      }}
    >
      <div className="block-element with-border grow flex flex-col relative">
        <div
          className={`${isPending ? "block" : "hidden"} with-rounded absolute left-0 top-0 right-0 bottom-0 bg-sp-gray-200/75 dark:bg-sp-gray-600/75 z-10 flex flex-col gap-4 items-center justify-center`}
        >
          <LoadingAnimationCircle />
          <span>{uploadStateDescription}</span>
        </div>
        <form
          onSubmit={(e) => {
            handleSubmit(e, formAction);
          }}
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
                  className="max-w-64"
                ></progress>
                <span>
                  {current}&#47;{limit} pictures in the queue
                </span>
              </div>
            )}
            {step === 2 && (
              <div className="flex grow items-center gap-4">
                <div className="hidden lg:block">
                  <StyledButton
                    icon={faCrop}
                    text="3/2"
                    buttonClassName={`with-border-active with-rounded ${ratio == 3 / 2 && ""}`}
                    className={`inline-block mr-2 ${ratio == 3 / 2 && "font-bold"}`}
                    onClick={() => setRatio(3 / 2)}
                  />
                  <StyledButton
                    icon={faCrop}
                    text="16/10"
                    buttonClassName={`with-border-active with-rounded ${ratio == 16 / 10 && ""}`}
                    className={`inline-block mr-2 ${ratio == 16 / 10 && "font-bold"}`}
                    onClick={() => setRatio(16 / 10)}
                  />
                  <StyledButton
                    icon={faCrop}
                    text="16/9"
                    buttonClassName={`with-border-active with-rounded ${ratio == 16 / 9 && ""}`}
                    className={`inline-block mr-2 ${ratio == 16 / 9 && "font-bold"}`}
                    onClick={() => setRatio(16 / 9)}
                  />
                  <StyledButton
                    icon={faCrop}
                    text="21/9"
                    buttonClassName={`with-border-active with-rounded ${ratio == 64 / 27 && ""}`}
                    className={`inline-block ${ratio == 64 / 27 && "font-bold"}`}
                    onClick={() => setRatio(64 / 27)}
                  />
                </div>
                <div className="block lg:hidden">
                  <StyledSelect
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
                    noBottomMargin
                    className="w-24"
                  >
                    <option value="3/2">3/2</option>
                    <option value="16/10">16/10</option>
                    <option value="16/9">16/9</option>
                    <option value="21/9">21/9</option>
                  </StyledSelect>
                </div>
              </div>
            )}
            {step === 2 && (
              <StyledButton
                icon={faXmark}
                text="Cancel"
                buttonClassName="with-border-active with-rounded"
                className="inline-block"
                onClick={() => {
                  setStep(1);
                  if (inputRef.current) inputRef.current.value = "";
                }}
              />
            )}
            {step === 2 && (
              <StyledButton
                icon={faAngleRight}
                text="Next"
                buttonClassName="btn-blue"
                className="text-white inline-block"
                onClick={() => setStep(step + 1)}
              />
            )}
            {(step === 3 || step === 4) && (
              <>
                {!isPending && (
                  <StyledButton
                    icon={faAngleLeft}
                    text="Back"
                    buttonClassName="with-border-active with-rounded"
                    className="inline-block"
                    onClick={() => setStep(2)}
                  />
                )}
                {step === 4 && (
                  <StyledButton
                    icon={faCheck}
                    text={isPending ? "Submitting..." : "Submit"}
                    buttonClassName="btn-blue"
                    className="text-white inline-block"
                    submit
                    disabled={isPending}
                  />
                )}
              </>
            )}
          </div>
          {step === 2 && (
            <div className="flex gap-4 p-4">
              <FontAwesomeIcon
                icon={faMinus}
                className="text-color-secondary"
              />
              <Slider
                min={100}
                max={300}
                value={zoom * 100}
                onChange={(value: number) => {
                  setZoom(value / 100);
                }}
              />
              <FontAwesomeIcon icon={faPlus} className="text-color-secondary" />
              <StyledLink
                href="/blog/perfect-screenshots#cropping"
                isExternal
                className="-mt-1.5 font-bold ml-2"
              >
                How do I crop?
              </StyledLink>
            </div>
          )}
        </form>
      </div>
    </UploadContext.Provider>
  );
}
