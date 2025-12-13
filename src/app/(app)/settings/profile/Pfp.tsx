"use client";

import {
  useState,
  useEffect,
  ChangeEvent,
  useRef,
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
import { Button } from "@/app/components/Button";
import { pfpUrl } from "@/lib/profileImages";
import FormMessage from "@/app/components/FormMessage";
import Modal from "@/app/components/Modal";
import BlockElement from "@/app/components/BlockElement";
import { ProfileFormState, ProfileFormFields } from "./Form";



const PfpPart =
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
    const [removePfp, setRemovePfp] = useState(false); // value of hidden input, when user wants to delete an existing profile picture
    const [pfpSrc, setPfpSrc] = useState(pfpUrl(defaults.pfp)); // pfp image src attribute
    const [cropPfpSrc, setCropPfpSrc] = useState(""); // crop pfp image src attribute
    const [pfpCropWindow, setPfpCropWindow] = useState(false); // display pfp crop window
    const [pfpCroppedAreaPixels, setPfpCroppedAreaPixels] =
      useState<Area | null>(null); // crop area
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [fileName, setFileName] = useState<string>("Profile picture image");
    const [currentPfpFile, setCurrentPfpFile] = useState<File | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const onCropComplete = (croppedArea: Area, croppedAreaPixels: Area) => {
      if (croppedAreaPixels && !isNaN(croppedAreaPixels.width)) {
        // check if not null and if numbers are actually inside the object
        setPfpCroppedAreaPixels(croppedAreaPixels);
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

    const handlePfpImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
      // handle image upload when input file is changed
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

      setCurrentPfpFile(file);

      const reader = new FileReader();

      setPfpCropWindow(true);

      reader.onloadend = () => {
        setCropPfpSrc(reader.result as string); // set image src as the uploaded one
      };

      reader.readAsDataURL(file);

      setFileName(file ? file.name : "Profile picture image");
    };

    const handleCancel = () => {
      setPfpCropWindow(false);
      setPfpSrc(pfpUrl(defaults.pfp)); // set pfp image src as an actual one
      setPfpCroppedAreaPixels(null);
      setRemovePfp(false);
      // Clear the file input value
      const fileInput = fileInputRef.current;
      if (fileInput) {
        fileInput.value = ""; // Clear the file input value
      }
      setFileName("Profile picture image");
      setCurrentPfpFile(null);
      setCropPfpSrc("");
    };
    
    const handleRemovePfp = () => {
      setRemovePfp(true);
      setPfpSrc(pfpUrl(null));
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
        const croppedDataURL = canvas.toDataURL("image/jpeg");

        // Set the cropped image as the source for the <img> tag
        setPfpSrc(croppedDataURL);

        canvas.parentNode?.removeChild(canvas);
      };

      image.src = cropPfpSrc;

      setRemovePfp(false); // set removePfp input type hidden
    };


    // Reset effect: run reset when resetTrigger changes
    useEffect(() => {
      if (typeof resetTrigger !== "undefined") {
        setPfpCropWindow(false);
        setPfpSrc(pfpUrl(defaults.pfp)); // Reset to the actual profile picture from defaults
        setPfpCroppedAreaPixels(null);
        setRemovePfp(false);
        setCropPfpSrc("");
        setCrop({ x: 0, y: 0 });
        setZoom(1);
        setFileName("Profile picture image");
        setCurrentPfpFile(null); // Also clear the file
        // Clear the file input value
        const fileInput = fileInputRef.current;
        if (fileInput) {
          fileInput.value = "";
        }
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [resetTrigger]);

    useEffect(() => {
      const changed = removePfp || !!currentPfpFile;
      onChange?.(changed);
    }, [removePfp, currentPfpFile, onChange]);

    return (
      <>
        <label className="mb-2 block">Profile picture</label>
        <div className="mb-4">
          <div className="inline-block align-top w-full md:w-1/2 xl:w-1/3 mb-2 md:mb-0">
            <BlockElement
              bgVariant="alternative"
              className="relative overflow-hidden h-56 flex items-center justify-center"
            >
              {pfpSrc && (
                <Image
                  src={pfpSrc}
                  width={500}
                  height={500}
                  alt="User's profile image"
                  style={{ objectFit: "cover" }}
                  className="block my-auto w-36 h-36 mx-auto rounded-full"
                />
              )}
            </BlockElement>
          </div>
          <div className="inline-block align-top md:pl-6 w-full md:w-1/2 xl:w-2/3">
            <div className="block relative mb-4">
              <FontAwesomeIcon
                icon={faImage}
                className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <label
                htmlFor="pfp"
                className="pl-10 pr-3 py-2 dark:text-sp-gray-100 w-full [&::-webkit-progress-bar]:cursor-pointer [&::-webkit-progress-bar]:hidden border border-sp-gray-200 dark:border-sp-gray-600 rounded-xl cursor-pointer flex items-center justify-start"
              >
                {fileName} {/* Display the file name or default text */}
                <input
                  className="hidden" // Hide the default file input
                  type="file"
                  id="pfp"
                  name="pfp"
                  onChange={handlePfpImageUpload}
                  onClick={handleCancel}
                  ref={fileInputRef}
                  accept="image/png,image/jpeg"
                />
              </label>
            </div>
            {(!!cropPfpSrc || pfpCropWindow || removePfp) ? (
              <Button
                icon={faXmark}
                onClick={handleCancel}
                text="Cancel"
              />
            ) : defaults.pfp && (
              <Button
                icon={faTrashCan}
                onClick={handleRemovePfp}
                text="Remove"
              />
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
        <Modal
          isOpen={pfpCropWindow}
          setIsOpen={setPfpCropWindow}
          fullHeight
          closeOnOutsideClick
        >
          <span className="text-2xl font-bold mb-6">Crop the image</span>
          <div className="relative w-full grow rounded-2xl overflow-hidden">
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
            <Button
              text="Crop"
              onClick={cropComplete}
              icon={faCheck}
              variant="green"
            />
            <Button
              text="Cancel"
              onClick={handleCancel}
              icon={faXmark}
              variant="red"
            />
          </div>
        </Modal>
      </>
    );
  };

export default PfpPart;
