"use client";

import {
  useState,
  useEffect,
  forwardRef,
  useImperativeHandle,
  ChangeEvent,
} from "react";
import Image from "next/image";
import Cropper, { Area } from "react-easy-crop";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCheck,
  faTrashCan,
  faImage,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { StyledButton } from "@/app/components/styledComponents/StyledButton";
import { pgUser } from "@/app/types/data/pgUser";
import { pfpUrl } from "@/lib/profileImages";
import { getUser } from "@/app/actions/user/getUser";
import FormMessage from "@/app/components/FormMessage";

const PfpPart = forwardRef(
  (
    {
      user,
      sendPfpState,
      state,
    }: {
      user: string;
      sendPfpState: (pfpState: boolean) => void;
      state: {
        banner: string;
        pfp: string;
        quickBio: string;
        bio: string;
        homeAirport: string;
        result: string;
      };
    },
    ref,
  ) => {
    const userObject: pgUser = JSON.parse(user);

    // pfp input
    const [actualHasPfp, setActualHasPfp] = useState(
      userObject.pfp ? true : false,
    ); // information from database if user has an image (boolean)
    const [actualPfpImage, setActualPfpImage] = useState(
      pfpUrl(userObject.pfp),
    ); // actual image that user has (url)

    const [isPfpActual, setIsPfpActual] = useState(true); // should current pfp image be displayed in preview?
    const [removePfp, setRemovePfp] = useState(false); // input type hidden value, which indicates if user wants to delete an existing profile picture
    const [pfpSrc, setPfpSrc] = useState(actualPfpImage); // pfp image src attribute

    const [cropPfpSrc, setCropPfpSrc] = useState(""); // crop pfp image src attribute
    const [pfpCropWindow, setPfpCropWindow] = useState(false); // display pfp crop window
    const [pfpCroppedAreaPixels, setPfpCroppedAreaPixels] =
      useState<Area | null>(null); // crop area
    const [crop, setCrop] = useState({ x: 0, y: 0 }); // crop idk why
    const [zoom, setZoom] = useState(1); // zoom idk why

    const [fileName, setFileName] = useState<string>("Profile picture image");

    const onCropComplete = (croppedArea: Area, croppedAreaPixels: Area) => {
      if (croppedAreaPixels && !isNaN(croppedAreaPixels.width)) {
        // check if not null and if numbers are actually inside the object
        setPfpCroppedAreaPixels(croppedAreaPixels);
      }
    };

    const setActual = () => {
      // get updated user data and apply
      getUser(userObject.id, "id").then((res) => {
        if (!res) return;
        // if pfp is being removed, set actual haspfp in state to false
        setActualHasPfp(!removePfp);
        setActualPfpImage(pfpUrl(JSON.parse(res).pfp));
        setIsPfpActual(true);
      });
    };

    useImperativeHandle(ref, () => ({
      setActual,
    }));

    useEffect(() => {
      sendPfpState(isPfpActual);

      if (pfpCropWindow) {
        document.body.classList.add("overflow-y-hidden");
      } else {
        document.body.classList.remove("overflow-y-hidden");
      }
    }, [isPfpActual, pfpCropWindow, sendPfpState]);

    useEffect(() => {
      if (state.result === "success") {
        const inputElement = document.getElementById("pfp") as HTMLInputElement;
        if (inputElement) {
          inputElement.value = "";
        }
      }
    }, [state]);

    const handlePfpImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
      // handle image upload when input file is changed
      if (!e.target.files) return;
      const file = e.target.files[0];

      if (!file) return;

      const { size, type } = file;

      if (size > 16777216) {
        // file size 16mb
        alert("too big");
        return handleCancelPfpUpload();
      } else if (
        type !== "image/jpg" &&
        type !== "image/jpeg" &&
        type !== "image/png"
      ) {
        alert("not the right type");
        return handleCancelPfpUpload();
      } else {
        console.log("file valid");
      }

      const reader = new FileReader();

      setPfpCropWindow(true);

      reader.onloadend = () => {
        setCropPfpSrc(reader.result as string); // set image src as the uploaded one
      };

      reader.readAsDataURL(file);

      setFileName(file ? file.name : "Profile picture image");
    };

    const handleCancelPfpUpload = () => {
      // cancel upload of an image on button click
      setPfpSrc(actualPfpImage); // set pfp image src as an actual one
      setIsPfpActual(true); // set pfp actual, as image upload has been cancelled
      setPfpCroppedAreaPixels(null);
      setRemovePfp(false);
      // Clear the file input value
      const fileInput = document.getElementById("pfp") as HTMLInputElement;
      if (fileInput) {
        fileInput.value = ""; // Clear the file input value
      }
      setFileName("Profile picture image");
    };

    const handleRemovePfp = () => {
      // remove an actual image on button click
      setRemovePfp(true); // user wants image removed, set this to input type hidden
      setIsPfpActual(false); // image is not actual because user wants image to be removed, so actual image is not displayed
      setPfpSrc(pfpUrl("")); // image src as the default one
    };

    const cropComplete = () => {
      setPfpCropWindow(false);

      const image = new window.Image();
      image.onload = () => {
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d")!;

        if (!pfpCroppedAreaPixels) return;

        // Set canvas dimensions to the cropped area
        canvas.width = pfpCroppedAreaPixels.width;
        canvas.height = pfpCroppedAreaPixels.height;

        // Draw the cropped portion of the image onto the canvas
        context.drawImage(
          image,
          pfpCroppedAreaPixels.x,
          pfpCroppedAreaPixels.y,
          pfpCroppedAreaPixels.width,
          pfpCroppedAreaPixels.height,
          0,
          0,
          canvas.width,
          canvas.height,
        );

        // Convert the cropped canvas to a Data URL
        const croppedDataURL = canvas.toDataURL("image/jpeg"); // You can change 'image/jpeg' to 'image/png' if needed

        // Set the cropped image as the source for the <img> tag
        setPfpSrc(croppedDataURL);

        canvas.parentNode?.removeChild(canvas);
      };

      image.src = cropPfpSrc;

      setRemovePfp(false); // set removePfp input type hidden
      setIsPfpActual(false); // set pfp not actual, as new image was chosen
    };

    const cancelCrop = () => {
      setPfpCropWindow(false);
      handleCancelPfpUpload();
    };

    return (
      <>
        <label className="mb-2 block">Profile picture</label>
        <div className="mb-4">
          <div className="inline-block align-top w-full md:w-1/2 xl:w-1/3 mb-2 md:mb-0">
            <div className="relative border border-bw5 dark:border-bw2 rounded-xl overflow-hidden h-56 bg-bw6 dark:bg-bw1 flex items-center justify-center">
              {pfpSrc ? (
                <Image
                  src={pfpSrc}
                  width={500}
                  height={500}
                  alt="User's profile image"
                  style={{ objectFit: "cover" }}
                  className="block my-auto w-36 h-36 mx-auto rounded-full"
                />
              ) : (
                ""
              )}
            </div>
          </div>
          <div className="inline-block align-top md:pl-6 w-full md:w-1/2 xl:w-2/3">
            <div className="block relative mb-4">
              <FontAwesomeIcon
                icon={faImage}
                className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <label
                htmlFor="pfp"
                className="form-input form-input-file with-background with-border with-rounded cursor-pointer w-full flex items-center justify-start"
              >
                {fileName} {/* Display the file name or default text */}
                <input
                  className="hidden" // Hide the default file input
                  type="file"
                  id="pfp"
                  name="pfp"
                  onChange={handlePfpImageUpload}
                  onClick={handleCancelPfpUpload}
                  accept="image/png,image/jpeg"
                />
              </label>
            </div>
            {isPfpActual && actualHasPfp ? (
              <StyledButton
                icon={faTrashCan}
                onClick={handleRemovePfp}
                buttonClassName="btn-default"
                text="Remove"
              />
            ) : !isPfpActual && !removePfp ? (
              <StyledButton
                icon={faXmark}
                onClick={cancelCrop}
                buttonClassName="btn-default"
                text="Cancel"
              />
            ) : (
              ""
            )}

            {!isPfpActual && removePfp ? (
              <StyledButton
                icon={faXmark}
                onClick={cancelCrop}
                buttonClassName="btn-default"
                text="Cancel"
              />
            ) : (
              ""
            )}
            <input
              type="hidden"
              value={JSON.stringify(pfpCroppedAreaPixels)}
              name="pfpCrop"
            />
            <input
              type="hidden"
              value={removePfp ? "remove" : "no-remove"}
              name="removePfp"
            />
            <FormMessage>{state.pfp}</FormMessage>
          </div>
        </div>
        <div
          className={`fixed flex justify-center items-center w-full h-screen bg-black/70 top-0 left-0 z-20 ${pfpCropWindow ? "" : "hidden"}`}
        >
          <div className="block-element w-full xl:w-1/2 p-6 h-[calc(100vh-140px)] xl:h-3/4 flex flex-col">
            <span className="text-2xl font-bold mb-6">Crop the image</span>
            <div className="relative w-full flex-grow rounded-2xl overflow-hidden">
              <Cropper
                image={cropPfpSrc}
                crop={crop}
                zoom={zoom}
                aspect={1 / 1}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            </div>
            <div className="w-full flex gap-2 mt-6">
              <StyledButton
                text="Crop"
                onClick={cropComplete}
                icon={faCheck}
                className="text-white"
                buttonClassName="btn btn-green"
              />
              <StyledButton
                text="Cancel"
                onClick={cancelCrop}
                icon={faXmark}
                className="text-white"
                buttonClassName="btn btn-red"
              />
            </div>
          </div>
        </div>
      </>
    );
  },
);

PfpPart.displayName = "PfpPart";

export default PfpPart;
