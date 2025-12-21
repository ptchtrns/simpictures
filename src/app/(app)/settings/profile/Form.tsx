"use client";

import {
  useState,
  useEffect,
  ChangeEvent,
  useRef,
} from "react";
import { Controller, useForm } from "react-hook-form";
import Cropper, { Area } from "react-easy-crop";
import Image from "next/image";
import axios from "axios";
import { HexColorInput, HexColorPicker } from "react-colorful";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faQuoteLeft,
  faFont,
  faLocationDot,
  faFloppyDisk,
  faPalette,
  faEyeDropper,
  faCheck,
  faXmark,
  faImage,
  faTrashCan,
} from "@fortawesome/free-solid-svg-icons";
import { updateProfile, UpdateProfileFormInputs, UpdateProfilePayload } from "@/app/actions/user/settings/updateProfile";
import Textarea from "@/app/components/Textarea";
import Input from "@/app/components/Input";
import ThemedReactAsyncSelect from "@/app/components/ThemedReactAsyncSelect";
import { Button } from "@/app/components/Button";
import { requestPresignedUrl } from "@/app/actions/user/requestPresignedUrl";
import { pgUser } from "@/app/types/data/pgUser";
import Modal from "@/app/components/Modal";
import { Tab, Tabs } from "@/app/components/Tabs";
import BlockElement from "@/app/components/BlockElement";
import { getBannerUrlByUuid, isBannerColor, pfpUrl } from "@/lib/profileImages";

// Normalize text for comparison in textarea
const normalize = (str: string) => 
  (str || "").replace(/\r\n/g, "\n").replace(/[\u200B-\u200D\uFEFF]/g, "").trim();

export default function GeneralForm({ userObject }: { userObject: pgUser }) {
  const { register, handleSubmit, control, setError, reset, formState: { isSubmitting, isDirty } } = useForm<UpdateProfileFormInputs>({
    defaultValues: {
      quickBio: userObject.quick_bio,
      bio: normalize(userObject.bio),
      homeAirportId: userObject.home_airport_id ? userObject.home_airport_id.toString() : undefined,
    }
  });
  
  // Profile Picture State
  const [pfpSrc, setPfpSrc] = useState(pfpUrl(userObject.pfp));
  const [removePfp, setRemovePfp] = useState(false);
  const [pfpCroppedAreaPixels, setPfpCroppedAreaPixels] = useState<Area | null>(null);
  const [cropPfpSrc, setCropPfpSrc] = useState("");
  const [pfpCropWindow, setPfpCropWindow] = useState(false);
  const [pfpCrop, setPfpCrop] = useState({ x: 0, y: 0 });
  const [pfpZoom, setPfpZoom] = useState(1);
  const [pfpFileName, setPfpFileName] = useState("Profile picture image");
  const [currentPfpFile, setCurrentPfpFile] = useState<File | null>(null);
  const pfpFileInputRef = useRef<HTMLInputElement | null>(null);
  
  // Banner State
  const [bannerMode, setBannerMode] = useState<"color" | "image">(
    !isBannerColor(userObject.banner) ? "image" : "color"
  );
  const [bannerImage, setBannerImage] = useState<string | null>(
    !isBannerColor(userObject.banner) ? getBannerUrlByUuid(userObject.banner) : null
  );
  const [color, setColor] = useState(
    isBannerColor(userObject.banner) ? userObject.banner : "#1da4de"
  );
  const [bannerCroppedAreaPixels, setBannerCroppedAreaPixels] = useState<Area | null>(null);
  const [showPickColor, setShowPickColor] = useState(false);
  const [cropBannerSrc, setCropBannerSrc] = useState("");
  const [bannerCropWindow, setBannerCropWindow] = useState(false);
  const [bannerCrop, setBannerCrop] = useState({ x: 0, y: 0 });
  const [bannerZoom, setBannerZoom] = useState(1);
  const [bannerFileName, setBannerFileName] = useState("Banner image");
  const [currentBannerFile, setCurrentBannerFile] = useState<File | null>(null);
  const bannerFileInputRef = useRef<HTMLInputElement | null>(null);

  // Form Fields State
  const [homeAirportInputValue, setHomeAirportInputValue] = useState("");

  // Change tracking
  const [imageDefaults] = useState({
    pfp: userObject.pfp,
    banner: {
      image: !isBannerColor(userObject.banner) && getBannerUrlByUuid(userObject.banner),
      color: isBannerColor(userObject.banner) && userObject.banner,
    },
  });

  const pfpChanged = removePfp || !!currentPfpFile;
  const bannerChanged = (() => {
    const defaultMode = imageDefaults.banner.image ? "image" : "color";
    return (
      bannerMode !== defaultMode ||
      (bannerMode === "image" && (!!currentBannerFile || bannerImage !== (imageDefaults.banner.image || ""))) ||
      (bannerMode === "color" && color !== (imageDefaults.banner.color || "#1da4de"))
    );
  })(); // IIFE is required here

  // Form submission
  const onSubmit = async (data: UpdateProfileFormInputs) => {
    const payload: UpdateProfilePayload = {
      pfpUuid: undefined,
      pfpCrop: pfpCroppedAreaPixels ? pfpCroppedAreaPixels : undefined,
      removePfp: removePfp,
      bannerUuid: undefined,
      bannerMode: bannerMode,
      bannerCrop: bannerCroppedAreaPixels ? bannerCroppedAreaPixels : undefined,
      bannerColor: bannerMode === "color" ? color : undefined,
      quickBio: data.quickBio,
      bio: data.bio,
      homeAirportId: data.homeAirportId ? Number(data.homeAirportId) : null,
    };

    // Upload banner image if exists
    if (currentBannerFile && currentBannerFile.size > 0 && bannerMode === "image") {
      const presignedUrlResponse = await requestPresignedUrl({ imageMimeType: currentBannerFile.type });
      
      if (!presignedUrlResponse.success || !presignedUrlResponse.data) {
        setError("banner", { type: "server", message: "Error initializing picture upload" });
        return;
      }

      const formData = new FormData();
      Object.entries(presignedUrlResponse.data.fields).forEach(([key, value]) => {
        formData.append(key, value);
      });
      formData.append("file", currentBannerFile);

      const upload = await fetch(presignedUrlResponse.data.presignedUrl, {
        method: "POST",
        body: formData,
      });
      
      if (!upload.ok) {
        setError("banner", { type: "server", message: "Error uploading the picture" });
        return;
      }
      payload.bannerUuid = presignedUrlResponse.data.uuid;
    }

    // Upload profile picture if exists
    if (currentPfpFile && currentPfpFile.size > 0 && !payload.removePfp) {
      const presignedUrlResponse = await requestPresignedUrl({ imageMimeType: currentPfpFile.type });

      if (!presignedUrlResponse.success || !presignedUrlResponse.data) {
        setError("pfp", { type: "server", message: "Error initializing picture upload" });
        return;
      }

      const formData = new FormData();
      Object.entries(presignedUrlResponse.data.fields).forEach(([key, value]) => {
        formData.append(key, value);
      });
      formData.append("file", currentPfpFile);

      const upload = await fetch(presignedUrlResponse.data.presignedUrl, {
        method: "POST",
        body: formData,
      });
      
      if (!upload.ok) {
        setError("pfp", { type: "server", message: "Error uploading the picture" });
        return;
      }
      payload.pfpUuid = presignedUrlResponse.data.uuid;
    }

    const response = await updateProfile(payload);

    if (response.fieldErrors) {
      Object.entries(response.fieldErrors).forEach(([field, message]) => {
        if (field) {
          setError(field as keyof UpdateProfileFormInputs, {
            type: "server",
            message: message as string,
          });
        }
      });
    }

    if (!response.success) {
      setError("root", { type: "server", message: response.message });
      return;
    }

    reset({
      quickBio: data.quickBio,
      bio: data.bio,
      homeAirportId: data.homeAirportId,
    });
    setCurrentPfpFile(null);
    setCurrentBannerFile(null);
    if(payload.removePfp) {
      setPfpSrc(pfpUrl(null));
    } else if(payload.pfpUuid) {
      setPfpSrc(pfpUrl(payload.pfpUuid));
    }
    setBannerImage(!isBannerColor(userObject.banner) ? getBannerUrlByUuid(userObject.banner) : null);
  };

  // Check if form is unchanged
  const isUnchanged = !isDirty && !bannerChanged && !pfpChanged;

  // Load airport options
  const loadAirportOptions = (inputValue: string, callback: (options: { value: string; label: string }[]) => void) => {
    axios.get("/api/v1/data/airports", { params: { q: inputValue } })
      .then((response) => {
        const options = response.data.map((airport: { id: string; gps_code: string; name: string }) => ({
          value: airport.id,
          label: `${airport.gps_code} - ${airport.name}`,
        }));
        callback(options);
      });
  };

  // Profile Picture Handlers
  const onPfpCropComplete = (_: Area, croppedAreaPixels: Area) => {
    if (croppedAreaPixels && !isNaN(croppedAreaPixels.width)) {
      setPfpCroppedAreaPixels(croppedAreaPixels);
    }
  };

  const handlePfpImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 16777216) {
      alert("File is too big");
      handlePfpCancel();
      return;
    }
    if (!["image/jpg", "image/jpeg", "image/png"].includes(file.type)) {
      alert("Wrong file format");
      handlePfpCancel();
      return;
    }

    setCurrentPfpFile(file);
    setPfpCropWindow(true);

    const reader = new FileReader();
    reader.onloadend = () => setCropPfpSrc(reader.result as string);
    reader.readAsDataURL(file);
    setPfpFileName(file.name);
  };

  const handlePfpCancel = () => {
    setPfpCropWindow(false);
    setPfpSrc(pfpUrl(imageDefaults.pfp));
    setPfpCroppedAreaPixels(null);
    setRemovePfp(false);
    if (pfpFileInputRef.current) pfpFileInputRef.current.value = "";
    setPfpFileName("Profile picture image");
    setCurrentPfpFile(null);
    setCropPfpSrc("");
  };

  const handleRemovePfp = () => {
    setRemovePfp(true);
    setPfpSrc(pfpUrl(null));
  };

  const pfpCropComplete = () => {
    setPfpCropWindow(false);
    if (!pfpCroppedAreaPixels) return;

    const image = new window.Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d")!;

      canvas.width = pfpCroppedAreaPixels.width;
      canvas.height = pfpCroppedAreaPixels.height;

      context.drawImage(
        image,
        pfpCroppedAreaPixels.x,
        pfpCroppedAreaPixels.y,
        pfpCroppedAreaPixels.width,
        pfpCroppedAreaPixels.height,
        0, 0,
        canvas.width,
        canvas.height
      );

      setPfpSrc(canvas.toDataURL("image/jpeg"));
    };
    image.src = cropPfpSrc;
    setRemovePfp(false);
  };

  // Banner Handlers
  const onBannerCropComplete = (_: Area, croppedAreaPixels: Area) => {
    if (croppedAreaPixels && !isNaN(croppedAreaPixels.width)) {
      setBannerCroppedAreaPixels(croppedAreaPixels);
    }
  };

  const handleBannerSelect = (value: "color" | "image") => {
    handleBannerCancel();
    setBannerMode(value);
    if (value === "color") {
      setColor(imageDefaults.banner.color || "#000000");
    } else {
      setBannerImage(imageDefaults.banner.image || "");
    }
  };

  const handleBannerImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 16777216) {
      alert("File is too big");
      handleBannerCancel();
      return;
    }
    if (!["image/jpg", "image/jpeg", "image/png"].includes(file.type)) {
      alert("Wrong file format");
      handleBannerCancel();
      return;
    }

    setCurrentBannerFile(file);
    setBannerCropWindow(true);

    const reader = new FileReader();
    reader.onloadend = () => setCropBannerSrc(reader.result as string);
    reader.readAsDataURL(file);
    setBannerFileName(file.name);
  };

  const handleBannerCancel = () => {
    setBannerCropWindow(false);
    setBannerImage(imageDefaults.banner.image || "");
    setBannerCroppedAreaPixels(null);
    setColor(imageDefaults.banner.color || "#000000");
    if (bannerFileInputRef.current) bannerFileInputRef.current.value = "";
    setBannerFileName("Banner image");
    setCurrentBannerFile(null);
    setCropBannerSrc("");
  };

  const bannerCropComplete = () => {
    setBannerCropWindow(false);
    if (!bannerCroppedAreaPixels) return;

    const image = new window.Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d")!;

      canvas.width = bannerCroppedAreaPixels.width;
      canvas.height = bannerCroppedAreaPixels.height;

      context.drawImage(
        image,
        bannerCroppedAreaPixels.x,
        bannerCroppedAreaPixels.y,
        bannerCroppedAreaPixels.width,
        bannerCroppedAreaPixels.height,
        0, 0,
        canvas.width,
        canvas.height
      );

      setBannerImage(canvas.toDataURL("image/jpeg"));
    };
    image.src = cropBannerSrc;
  };

  // Effects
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

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
    };
  }, []);

  const fetchAirportName = (airportId: number | null) => {
    if (!airportId) {
      setHomeAirportInputValue("");
      return;
    }
    
    axios.get(`/api/v1/data/airport/${airportId}`)
      .then((response) => {
        const airport = response.data;
        setHomeAirportInputValue(`${airport.gps_code} - ${airport.name}`);
      });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      {/* Banner Section */}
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
              <div className="h-56 w-full" style={{ backgroundColor: color }} />
            )}
          </BlockElement>
        </div>
        <div className="inline-block align-top md:pl-6 w-full md:w-1/2 xl:w-2/3">
          <Tabs className="mb-2" gap={3}>
            <Tab onClick={() => handleBannerSelect("color")} active={bannerMode === "color"}>
              Color
            </Tab>
            <Tab onClick={() => handleBannerSelect("image")} active={bannerMode === "image"}>
              Image
            </Tab>
          </Tabs>
          {bannerMode === "color" && (
            <div className="relative">
              <div id="pickColorButton">
                <Button icon={faEyeDropper} text="Pick a color" onClick={() => setShowPickColor(!showPickColor)} />
              </div>
              <BlockElement
                className={`absolute p-4 z-5 ${showPickColor ? "" : "hidden"}`}
                id="pickColor"
              >
                <HexColorPicker color={color} onChange={setColor} className="mb-2" style={{ width: "auto" }} />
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
                  className="pl-10 pr-3 py-2 dark:text-sp-gray-100 w-full border border-sp-gray-200 dark:border-sp-gray-600 rounded-xl cursor-pointer flex items-center justify-start"
                >
                  {bannerFileName}
                  <input
                    className="hidden"
                    type="file"
                    id="bannerImage"
                    onChange={handleBannerImageChange}
                    ref={bannerFileInputRef}
                    accept="image/png,image/jpeg"
                  />
                </label>
              </div>
              {(!!cropBannerSrc || bannerCropWindow || !!currentBannerFile) && (
                <Button icon={faXmark} text="Cancel" onClick={handleBannerCancel} />
              )}
            </>
          )}
        </div>
      </div>

      {/* Banner Crop Modal */}
      <Modal isOpen={bannerCropWindow} setIsOpen={setBannerCropWindow} fullHeight closeOnOutsideClick>
        <span className="text-2xl font-bold mb-6">Crop the image</span>
        <div className="relative w-full grow rounded-2xl overflow-hidden">
          <Cropper
            image={cropBannerSrc}
            crop={bannerCrop}
            zoom={bannerZoom}
            aspect={2.5 / 1}
            onCropChange={setBannerCrop}
            onZoomChange={setBannerZoom}
            onCropComplete={onBannerCropComplete}
          />
        </div>
        <div className="w-full flex gap-2 mt-6">
          <Button icon={faCheck} text="Crop" variant="green" onClick={bannerCropComplete} />
          <Button icon={faXmark} text="Cancel" variant="red" onClick={handleBannerCancel} />
        </div>
      </Modal>

      {/* Profile Picture Section */}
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
              className="pl-10 pr-3 py-2 dark:text-sp-gray-100 w-full border border-sp-gray-200 dark:border-sp-gray-600 rounded-xl cursor-pointer flex items-center justify-start"
            >
              {pfpFileName}
              <input
                className="hidden"
                type="file"
                id="pfp"
                onChange={handlePfpImageUpload}
                ref={pfpFileInputRef}
                accept="image/png,image/jpeg"
              />
            </label>
          </div>
          {(!!cropPfpSrc || pfpCropWindow || removePfp) ? (
            <Button icon={faXmark} onClick={handlePfpCancel} text="Cancel" />
          ) : (
            imageDefaults.pfp && <Button icon={faTrashCan} onClick={handleRemovePfp} text="Remove" />
          )}
        </div>
      </div>

      {/* PFP Crop Modal */}
      <Modal isOpen={pfpCropWindow} setIsOpen={setPfpCropWindow} fullHeight closeOnOutsideClick>
        <span className="text-2xl font-bold mb-6">Crop the image</span>
        <div className="relative w-full grow rounded-2xl overflow-hidden">
          <Cropper
            image={cropPfpSrc}
            crop={pfpCrop}
            zoom={pfpZoom}
            aspect={1}
            onCropChange={setPfpCrop}
            onZoomChange={setPfpZoom}
            onCropComplete={onPfpCropComplete}
          />
        </div>
        <div className="w-full flex gap-2 mt-6">
          <Button text="Crop" onClick={pfpCropComplete} icon={faCheck} variant="green" />
          <Button text="Cancel" onClick={handlePfpCancel} icon={faXmark} variant="red" />
        </div>
      </Modal>

      {/* Quick Bio */}
      <Input
        label="Quick bio"
        icon={faQuoteLeft}
        type="text"
        placeholder="Quick bio"
        id="quickBio"
        {...register("quickBio", { maxLength: 50 })}
        autoComplete="off"
        withCount
      />

      {/* Bio */}
      <Textarea
        label="Bio"
        icon={faFont}
        rows={8}
        placeholder="Full bio"
        id="bio"
        {...register("bio",
          {
            maxLength: 500,
            setValueAs: (value) => normalize(value),
          }
        )}
        maxLength={500}
        autoComplete="off"
        withCount
      />

      {/* Home Airport */}
      <Controller
        name="homeAirportId"
        control={control}
        render={({ field }) => 
          <ThemedReactAsyncSelect
            label="Home airport"
            id="homeAirport"
            cacheOptions
            loadOptions={loadAirportOptions}
            defaultOptions
            icon={faLocationDot}
            placeholder="EFHK - Helsinki Vantaa Airport"
            value={field.value ? { value: field.value.toString(), label: homeAirportInputValue } : null}
            onChange={(option: { value: string; label: string } | null) => {
              const value = option ? Number(option.value) : null;
              field.onChange(value);
              fetchAirportName(Number(value));
            }}
          />
        }
      />

      {/* Submit Button */}
      <Button
        submit
        icon={faFloppyDisk}
        text={isSubmitting ? "Saving changes..." : "Save changes"}
        variant="blue"
        disabled={isSubmitting || isUnchanged}
      />
    </form>
  );
}
