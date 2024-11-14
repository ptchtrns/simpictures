"use client";

import {
  useState,
  useEffect,
  forwardRef,
  useImperativeHandle,
  ChangeEvent,
  MouseEvent,
} from "react";
import Image from "next/image";
import { HexColorPicker, HexColorInput } from "react-colorful";
import Cropper, { Area } from "react-easy-crop";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCheck,
  faEyeDropper,
  faImage,
  faPalette,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { StyledButton } from "@/app/components/styledComponents/StyledButton";
import StyledSelect from "@/app/components/styledComponents/StyledSelect";
import { getBannerUrlByUuid, isBannerColor } from "@/lib/profileImages";
import { getUser } from "@/app/actions/user/getUser";
import FormMessage from "@/app/components/FormMessage";
import { pgUser } from "@/app/types/data/pgUser";

/**
 *
 * @param user
 * @param sendBannerState thing for submit button to appear if something has changed on the form
 * @returns
 */

const BannerPart = forwardRef(
  (
    {
      user,
      sendBannerState,
      state,
    }: {
      user: string;
      sendBannerState: (pfpState: boolean) => void;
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

    // banner input

    // actual
    const [actualBannerImage, setActualBannerImage] = useState(
      !isBannerColor(userObject.banner) &&
        getBannerUrlByUuid(userObject.banner),
    ); // actual user's banner data in database
    const [actualBannerColor, setActualBannerColor] = useState(
      isBannerColor(userObject.banner) && userObject.banner,
    ); // actual user's banner data in database
    const [isBannerImageActual, setIsBannerImageActual] = useState(
      !isBannerColor(userObject.banner) ? true : false,
    ); // if banner is actual, then true. if colour, then false

    // previews
    const [bannerImage, setBannerImage] = useState(actualBannerImage); // banner image upload preview
    const [color, setColor] = useState<false | string>(
      actualBannerColor ? actualBannerColor : "#000000",
    ); // banner color preview

    // control views of banner input
    const [showPickColor, setShowPickColor] = useState(false); // color pickmenu
    const [showBannerImage, setShowBannerImage] = useState(
      actualBannerImage ? true : false,
    ); // should the image be shown or color

    // banner
    const [selectedBannerMode, setBannerMode] = useState(
      isBannerColor(userObject.banner) ? "color" : "image",
    ); // which mode of banner is selected in the input

    // cropping stuff
    const [cropBannerSrc, setCropBannerSrc] = useState(""); // crop pfp image src attribute
    const [bannerCropWindow, setBannerCropWindow] = useState(false); // display pfp crop window
    const [bannerCroppedAreaPixels, setBannerCroppedAreaPixels] =
      useState<Area | null>(null); // crop area
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);

    const [fileName, setFileName] = useState<string>("Banner image");

    const setActual = () => {
      getUser(userObject.id, "id").then((res) => {
        if (!res) return;
        if (showBannerImage) {
          setActualBannerImage(getBannerUrlByUuid(JSON.parse(res).banner));
          setActualBannerColor(false);
          setIsBannerImageActual(true);
        } else {
          setActualBannerImage(false);
          setActualBannerColor(JSON.parse(res).banner);
          setIsBannerImageActual(false);
        }
      });
    };

    useImperativeHandle(ref, () => ({
      setActual,
    }));

    const pickColorClick = () => {
      setShowPickColor(!showPickColor);
    };

    const onCropComplete = (croppedArea: Area, croppedAreaPixels: Area) => {
      if (croppedAreaPixels && !isNaN(croppedAreaPixels.width)) {
        // check if not null and if numbers are actually inside the object
        setBannerCroppedAreaPixels(croppedAreaPixels);
      }
    };

    useEffect(() => {
      if (
        (selectedBannerMode === "image" && isBannerImageActual) ||
        (selectedBannerMode === "color" && actualBannerColor === color)
      ) {
        //if no changes
        // thing for submit button to appear if something has changed on the form
        sendBannerState(true);
      } //if there are changes
      else {
        sendBannerState(false);
      }
      if (bannerCropWindow) {
        document.body.classList.add("overflow-y-hidden");
      } else {
        document.body.classList.remove("overflow-y-hidden");
      }
      const handleOutsideClick = (event: MouseEvent | TouchEvent) => {
        if (
          event.target instanceof HTMLElement &&
          !event.target.closest("#pickColor") &&
          !event.target.closest("#pickColorButton")
        ) {
          setShowPickColor(false);
        }
      };

      // Attach the event listener when the component mounts
      document.addEventListener(
        "mousedown",
        handleOutsideClick as EventListener,
      );
      document.addEventListener(
        "touchstart",
        handleOutsideClick as EventListener,
      );

      // Clean up the event listener when the component unmounts
      return () => {
        document.removeEventListener(
          "mousedown",
          handleOutsideClick as EventListener,
        );
        document.removeEventListener(
          "touchstart",
          handleOutsideClick as EventListener,
        );
      };
    }, [
      bannerImage,
      actualBannerImage,
      color,
      actualBannerColor,
      selectedBannerMode,
      bannerCropWindow,
      isBannerImageActual,
      sendBannerState,
    ]);

    useEffect(() => {
      if (state.result === "success" || selectedBannerMode === "color") {
        const inputElement = document.getElementById(
          "bannerImage",
        ) as HTMLInputElement;
        if (inputElement) {
          inputElement.value = "";
        }
      }
    }, [state, selectedBannerMode]);

    const handleBannerSelect = (e: ChangeEvent<HTMLSelectElement>) => {
      handleCancelBannerImageUpload();
      setBannerMode(e.target.value);
      if (e.target.value === "image") {
        if (actualBannerImage) {
          setShowBannerImage(true);
        } else {
          setColor(actualBannerColor);
        }
      } else if ((e.target.value = "color")) {
        setShowBannerImage(false);
      }
    };

    const handleBannerImageChange = (e: ChangeEvent<HTMLInputElement>) => {
      if (!e.target.files) return;
      const file = e.target.files[0];

      if (!file) return;

      const { size, type } = file;

      if (size > 16777216) {
        // file size 16mb
        alert("too big");
        return handleCancelBannerImageUpload();
      } else if (
        type !== "image/jpg" &&
        type !== "image/jpeg" &&
        type !== "image/png"
      ) {
        alert("not the right type");
        return handleCancelBannerImageUpload();
      } else {
        console.log("file valid");
      }

      const reader = new FileReader();

      setBannerCropWindow(true);

      reader.onloadend = () => {
        setCropBannerSrc(reader.result as string);
      };

      reader.readAsDataURL(file);

      setFileName(file ? file.name : "Banner image");
    };

    const handleCancelBannerImageUpload = () => {
      setBannerImage(actualBannerImage);
      setIsBannerImageActual(true);
      // Clear the file input value
      const fileInput = document.getElementById(
        "bannerImage",
      ) as HTMLInputElement;
      if (fileInput) {
        fileInput.value = ""; // Clear the file input value
      }

      if (actualBannerImage) {
        setShowBannerImage(true);
      } else {
        setShowBannerImage(false);
      }

      setFileName("Banner image");
    };

    const cropComplete = () => {
      setBannerCropWindow(false);

      const image = new window.Image();
      image.onload = () => {
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d")!;

        if (!bannerCroppedAreaPixels) return;

        // Set canvas dimensions to the cropped area
        canvas.width = bannerCroppedAreaPixels.width;
        canvas.height = bannerCroppedAreaPixels.height;

        // Draw the cropped portion of the image onto the canvas
        context.drawImage(
          image,
          bannerCroppedAreaPixels.x,
          bannerCroppedAreaPixels.y,
          bannerCroppedAreaPixels.width,
          bannerCroppedAreaPixels.height,
          0,
          0,
          canvas.width,
          canvas.height,
        );

        // Convert the cropped canvas to a Data URL
        const croppedDataURL = canvas.toDataURL("image/jpeg"); // You can change 'image/jpeg' to 'image/png' if needed

        // Set the cropped image as the source for the <img> tag
        setBannerImage(croppedDataURL);

        canvas.parentNode?.removeChild(canvas);
      };

      image.src = cropBannerSrc;

      setIsBannerImageActual(false);

      setShowBannerImage(true);
    };

    const cancelCrop = () => {
      setBannerCropWindow(false);
      handleCancelBannerImageUpload();
    };
    return (
      <>
        <label className="mb-2 block">Banner</label>
        <div className="mb-4">
          <div className="inline-block align-top w-full md:w-1/2 xl:w-1/3 mb-2 md:mb-0">
            <div
              className={`relative border border-bw5 dark:border-bw2 with-rounded overflow-hidden ${showBannerImage ? "bg-bw6 dark:bg-bw1" : ""} h-56 flex items-center justify-center`}
            >
              {showBannerImage && bannerImage ? (
                <Image
                  src={bannerImage}
                  width={1000}
                  height={1000}
                  alt="User's banner image"
                  style={{ objectFit: "cover" }}
                  className="block w-full with-rounded"
                />
              ) : (
                <div
                  className={`h-56 w-full`}
                  {...(color && { style: { backgroundColor: color } })}
                ></div>
              )}
            </div>
          </div>
          <div className="inline-block align-top md:pl-6 w-full md:w-1/2 xl:w-2/3">
            <StyledSelect
              name="bannerType"
              onChange={handleBannerSelect}
              value={selectedBannerMode}
              id="chooseType"
            >
              <option value="color">Color</option>
              <option value="image">Image</option>
            </StyledSelect>
            {selectedBannerMode === "color" && color ? (
              <div className="relative">
                <StyledButton
                  icon={faEyeDropper}
                  text="Pick a color"
                  buttonClassName="btn-default"
                  onClick={pickColorClick}
                />
                <div
                  className={`absolute block-element p-4 z-[5] ${
                    showPickColor ? "" : "hidden"
                  }`}
                  id="pickColor"
                >
                  <HexColorPicker
                    color={color}
                    onChange={setColor}
                    className="mb-2"
                    style={{ width: "auto" }}
                  />
                  <div className="block relative">
                    <HexColorInput
                      color={color}
                      onChange={setColor}
                      className="form-input with-background with-border with-rounded"
                    />
                    <FontAwesomeIcon
                      icon={faPalette}
                      className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                    />
                  </div>
                </div>
              </div>
            ) : (
              ""
            )}
            {selectedBannerMode === "image" ? (
              <>
                <div className="block relative mb-4">
                  <FontAwesomeIcon
                    icon={faImage}
                    className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                  />
                  <label
                    htmlFor="bannerImage"
                    className="form-input form-input-file with-background with-border with-rounded cursor-pointer w-full flex items-center justify-start"
                  >
                    {fileName} {/* Display the file name or default text */}
                    <input
                      className="hidden" // Hide the default file input
                      type="file"
                      id="bannerImage"
                      name="bannerImage"
                      onChange={handleBannerImageChange}
                      onClick={handleCancelBannerImageUpload}
                      accept="image/png,image/jpeg"
                    />
                  </label>
                </div>
                {isBannerImageActual ? (
                  ""
                ) : (
                  <StyledButton
                    icon={faXmark}
                    text="Cancel"
                    buttonClassName="btn-default"
                    onClick={handleCancelBannerImageUpload}
                  />
                )}
              </>
            ) : (
              ""
            )}
            <FormMessage>{state.banner}</FormMessage>
            <input
              type="hidden"
              value={color ? color : "#000000"}
              name="bannerColor"
            />
            <input
              type="hidden"
              value={showBannerImage && bannerImage ? "image" : "color"}
              name="bannerMode"
            />
            <input
              type="hidden"
              value={JSON.stringify(bannerCroppedAreaPixels)}
              name="bannerCrop"
            />
          </div>
        </div>
        <div
          className={`fixed flex justify-center items-center w-full h-screen bg-black/70 top-0 left-0 z-20 ${bannerCropWindow ? "" : "hidden"}`}
        >
          <div className="block-element w-full xl:w-1/2 p-6 h-[calc(100vh-140px)] xl:h-3/4 flex flex-col">
            <span className="text-2xl font-bold mb-6">Crop the image</span>
            <div className="relative w-full flex-grow rounded-2xl overflow-hidden">
              <Cropper
                image={cropBannerSrc}
                crop={crop}
                zoom={zoom}
                aspect={2.5 / 1}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            </div>
            <div className="w-full flex gap-2 mt-6">
              <StyledButton
                icon={faCheck}
                text="Crop"
                className="text-white"
                buttonClassName="btn btn-green"
                onClick={cropComplete}
              />
              <StyledButton
                icon={faXmark}
                text="Cancel"
                className="text-white"
                buttonClassName="btn btn-red"
                onClick={cancelCrop}
              />
            </div>
          </div>
        </div>
      </>
    );
  },
);

BannerPart.displayName = "BannerPart";

export default BannerPart;
