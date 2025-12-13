"use client";

import {
  useState,
  useEffect,
  ChangeEvent,
  useRef,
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
import { Button } from "@/app/components/Button";
import FormMessage from "@/app/components/FormMessage";
import Modal from "@/app/components/Modal";
import { Tab, Tabs } from "@/app/components/Tabs";
import BlockElement from "@/app/components/BlockElement";
import { ProfileFormFields, ProfileFormState } from "./Form";

const BannerPart =
  (
    {
      state,
      defaults,
      resetTrigger,
      onChange,
    }: {
      state: ProfileFormState;
      defaults: ProfileFormFields;
      resetTrigger?: number;
      onChange: (changed: boolean) => void;
    },
  ) => {
    const [bannerImage, setBannerImage] = useState(
      defaults.banner.image || ""
    ); // banner image preview
    const [color, setColor] = useState<string>(
      defaults.banner.color || "#000000",
    ); // banner color preview
    const [bannerMode, setBannerMode] = useState<"color" | "image">(
      defaults.banner.image ? "image" : "color",
    ); // which mode of banner is selected
    const [showPickColor, setShowPickColor] = useState(false); // color pick menu
    const [cropBannerSrc, setCropBannerSrc] = useState(""); // crop banner image src attribute
    const [bannerCropWindow, setBannerCropWindow] = useState(false); // display banner crop window
    const [bannerCroppedAreaPixels, setBannerCroppedAreaPixels] =
      useState<Area | null>(null); // crop area
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [fileName, setFileName] = useState<string>("Banner image");
    const [currentBannerFile, setCurrentBannerFile] = useState<File | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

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
      if (!state.error) {
        const inputElement = fileInputRef.current;
        if (inputElement) {
          inputElement.value = "";
        }
      }
    }, [state]);

    useEffect(() => {
      const handleOutsideClick = (event: MouseEvent | TouchEvent) => {
        if (
          event.target instanceof HTMLElement &&
          !event.target.closest("#pickColor") &&
          !event.target.closest("#pickColorButton")
        ) {
          setShowPickColor(false);
        }
      };

      document.addEventListener("mousedown", handleOutsideClick as EventListener);
      document.addEventListener("touchstart", handleOutsideClick as EventListener);

      return () => {
        document.removeEventListener("mousedown", handleOutsideClick as EventListener);
        document.removeEventListener("touchstart", handleOutsideClick as EventListener);
      };
    }, []);

    const handleBannerSelect = (value: "color" | "image") => {
      handleCancel();
      setBannerMode(value);
      if (value === "color") {
        setColor(defaults.banner.color || "#000000");
      } else {
        setBannerImage(defaults.banner.image || "");
      }
    };

    const handleBannerImageChange = (e: ChangeEvent<HTMLInputElement>) => {
      if (!e.target.files) return;
      const file = e.target.files[0];

      if (!file) return;

      const { size, type } = file;

      // file size 16mb
      if (size > 16777216) {
        alert("File is too big");
        return handleCancel();
      } else if (
        type !== "image/jpg" &&
        type !== "image/jpeg" &&
        type !== "image/png"
      ) {
        alert("Wrong file format");
        return handleCancel();
      }

      setCurrentBannerFile(file);

      const reader = new FileReader();

      setBannerCropWindow(true);

      reader.onloadend = () => {
        setCropBannerSrc(reader.result as string);
      };

      reader.readAsDataURL(file);

      setFileName(file ? file.name : "Banner image");
    };

    const handleCancel = () => {
      setBannerCropWindow(false);
      setBannerImage(defaults.banner.image || "");
      setBannerCroppedAreaPixels(null);
      setColor(defaults.banner.color || "#000000");
      // Clear the file input value
      const fileInput = fileInputRef.current;
      if (fileInput) {
        fileInput.value = "";
      }
      setFileName("Banner image");
      setCurrentBannerFile(null);
      setCropBannerSrc("");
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
        const croppedDataURL = canvas.toDataURL("image/jpeg");

        // Set the cropped image as the source for the <img> tag
        setBannerImage(croppedDataURL);

        canvas.parentNode?.removeChild(canvas);
      };

      image.src = cropBannerSrc;
    };

    // Reset effect: run reset when resetTrigger changes
    useEffect(() => {
      if (typeof resetTrigger !== "undefined") {
        setBannerCropWindow(false);
        setBannerImage(defaults.banner.image || "");
        setColor(defaults.banner.color || "#000000");
        setBannerMode(defaults.banner.image ? "image" : "color");
        setBannerCroppedAreaPixels(null);
        setCropBannerSrc("");
        setCrop({ x: 0, y: 0 });
        setZoom(1);
        setFileName("Banner image");
        setCurrentBannerFile(null);
        // Clear the file input value
        const fileInput = fileInputRef.current;
        if (fileInput) {
          fileInput.value = "";
        }
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [resetTrigger]);

    useEffect(() => {
      const defaultMode = defaults.banner.image ? "image" : "color";
      const isChanged = 
        bannerMode !== defaultMode ||
        (bannerMode === "image" && (!!currentBannerFile || (bannerImage !== (defaults.banner.image || "")))) ||
        (bannerMode === "color" && color !== (defaults.banner.color || "#000000"));
      onChange?.(isChanged);
    }, [bannerMode, currentBannerFile, bannerImage, color, defaults.banner, onChange]);
    return (
      <>
        <label className="mb-2 block">Banner</label>
        <div className="mb-4">
          <div className="inline-block align-top w-full md:w-1/2 xl:w-1/3 mb-2 md:mb-0">
            <BlockElement
              bgVariant="alternative"
              className="relative rounded-xl overflow-hidden h-56 flex items-center justify-center"
            >
              {bannerMode === "image" && bannerImage ? (
                <Image
                  src={bannerImage}
                  width={1000}
                  height={1000}
                  alt="User's banner image"
                  style={{ objectFit: "cover" }}
                  className="block w-full rounded-xl"
                />
              ) : (
                <div
                  className="h-56 w-full"
                  style={{ backgroundColor: color }}
                ></div>
              )}
            </BlockElement>
          </div>
          <div className="inline-block align-top md:pl-6 w-full md:w-1/2 xl:w-2/3">
            <input type="hidden" name="bannerType" value={bannerMode} />
            <Tabs className="mb-2" gap={3}>
              <Tab
                onClick={() => handleBannerSelect("color")}
                active={bannerMode === "color"}
              >
                Color
              </Tab>
              <Tab
                onClick={() => handleBannerSelect("image")}
                active={bannerMode === "image"}
              >
                Image
              </Tab>
            </Tabs>
            {bannerMode === "color" && (
              <div className="relative">
                <div id="pickColorButton">
                  <Button
                    icon={faEyeDropper}
                    text="Pick a color"
                    onClick={pickColorClick}
                  />
                </div>
                <BlockElement
                  className={`absolute p-4 z-5 ${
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
                      className="pl-10 pr-3 py-2 dark:text-sp-gray-100 w-full outline-hidden border border-sp-gray-200 dark:border-sp-gray-600 rounded-xl"
                    />
                    <FontAwesomeIcon
                      icon={faPalette}
                      className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                    />
                  </div>
                </BlockElement>
              </div>
            )}
            {bannerMode === "image" && (
              <>
                <div className="block relative mb-4">
                  <FontAwesomeIcon
                    icon={faImage}
                    className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                  />
                  <label
                    htmlFor="bannerImage"
                    className="pl-10 pr-3 py-2 dark:text-sp-gray-100 w-full [&::-webkit-progress-bar]:cursor-pointer [&::-webkit-progress-bar]:hidden border border-sp-gray-200 dark:border-sp-gray-600 rounded-xl cursor-pointer flex items-center justify-start"
                  >
                    {fileName}
                    <input
                      className="hidden"
                      type="file"
                      id="bannerImage"
                      name="bannerImage"
                      onChange={handleBannerImageChange}
                      onClick={handleCancel}
                      ref={fileInputRef}
                      accept="image/png,image/jpeg"
                    />
                  </label>
                </div>
                {(!!cropBannerSrc || bannerCropWindow || !!currentBannerFile) ? (
                  <Button
                    icon={faXmark}
                    text="Cancel"
                    onClick={handleCancel}
                  />
                ) : null}
              </>
            )}
            <FormMessage>{state.banner}</FormMessage>
            <input
              type="hidden"
              value={color || "#000000"}
              name="bannerColor"
            />
            <input
              type="hidden"
              value={bannerMode}
              name="bannerMode"
            />
            <input
              type="hidden"
              value={JSON.stringify(bannerCroppedAreaPixels)}
              name="bannerCrop"
            />
          </div>
        </div>
        <Modal
          isOpen={bannerCropWindow}
          setIsOpen={setBannerCropWindow}
          fullHeight
          closeOnOutsideClick
        >
          <span className="text-2xl font-bold mb-6">Crop the image</span>
          <div className="relative w-full grow rounded-2xl overflow-hidden">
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
            <Button
              icon={faCheck}
              text="Crop"
              variant="green"
              onClick={cropComplete}
            />
            <Button
              icon={faXmark}
              text="Cancel"
              variant="red"
              onClick={handleCancel}
            />
          </div>
        </Modal>
      </>
    );
  };

export default BannerPart;
