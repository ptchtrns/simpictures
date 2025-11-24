"use client";

import { faCloudArrowUp } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useCallback, useContext, useEffect, useRef, useState } from "react";
import Cropper, { Area } from "react-easy-crop";
import { UploadContext } from "../Form";

export default function UploadPart() {
  const {
    step,
    setStep,
    ratio,
    zoom,
    setZoom,
    previewURL,
    setPreviewURL,
    croppedAreaPixels,
    setCroppedAreaPixels,
    setAcceptedFile,
    inputRef,
    crop,
    setCrop,
  } = useContext(UploadContext);

  const [lineWidth, setLineWidth] = useState(0);
  const [lineHeight, setLineHeight] = useState(0);

  const cropGridRef = useRef<HTMLDivElement | null>(null);

  const setHorizontalLine = () => {
    if (!cropGridRef.current) {
      cropGridRef.current = document.querySelector(
        "div.reactEasyCrop_CropArea.reactEasyCrop_CropAreaGrid"
      );
      if (!cropGridRef.current) return;
    }
    setLineWidth(cropGridRef.current.clientWidth / 3);
    setLineHeight(cropGridRef.current.clientHeight / 3);
  };

  const [isDragging, setIsDragging] = useState(false);

  const onDrop = useCallback(
    (files: File[]) => {
      if (files && files.length > 0) {
        const validFiles = files.filter(
          (file) => file.type === "image/jpeg" || file.type === "image/png",
        );
        if (validFiles.length === 0)
          return alert("Only .png and .jpeg files allowed");
        setPreviewURL(URL.createObjectURL(files[0]));
        setAcceptedFile(files[0]);
        setStep(2);
      }
    },
    [setPreviewURL, setAcceptedFile, setStep],
  );

  // Handle file input click
  const handleClick = () => {
    if (inputRef) inputRef.current?.click();
  };

  // Handle paste event
  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      if (event.clipboardData?.files.length) {
        const files = Array.from(event.clipboardData.files);
        onDrop(files);
      }
    };

    document.addEventListener("paste", handlePaste);

    return () => {
      document.removeEventListener("paste", handlePaste);
    };
  }, [onDrop]);

  // Handle drag-and-drop
  useEffect(() => {
    const handleDragOver = (event: DragEvent) => {
      event.preventDefault();
      setIsDragging(true);
    };

    const handleDrop = (event: DragEvent) => {
      event.preventDefault();
      setIsDragging(false);
      const files = event.dataTransfer?.files;
      if (files?.length) {
        onDrop(Array.from(files));
      }
    };

    const handleDragLeave = () => setIsDragging(false);

    document.addEventListener("dragover", handleDragOver);
    document.addEventListener("drop", handleDrop);
    document.addEventListener("dragleave", handleDragLeave);

    return () => {
      document.removeEventListener("dragover", handleDragOver);
      document.removeEventListener("drop", handleDrop);
      document.removeEventListener("dragleave", handleDragLeave);
    };
  }, [onDrop]);

  const onCropComplete = (croppedArea: Area, croppedAreaPixels: Area) => {
    if (croppedAreaPixels && !isNaN(croppedAreaPixels.width)) {
      setCroppedAreaPixels(croppedAreaPixels);
    }
  };

  return (
    <div>
      <div className={step === 1 ? "block" : "hidden"}>
        <div
          className={`h-[calc(85vh-12rem)] rounded-[11px] flex justify-center items-center text-center flex-col ${isDragging ? "bg-gray-300" : "hover:bg-sp-gray-200 dark:hover:bg-sp-gray-500"} cursor-pointer`}
          onClick={handleClick}
        >
          <input
            type="file"
            ref={inputRef}
            style={{ display: "none" }}
            accept="image/jpeg,image/png"
            onChange={(e) => {
              if (e.target.files) onDrop(Array.from(e.target.files));
            }}
          />
          <div>
            <FontAwesomeIcon icon={faCloudArrowUp} className="h-24 mb-2" />
          </div>
          <span className="px-4 text-pretty">
            Drag and drop, click here or paste (ctrl + v) to upload a picture
          </span>
        </div>
      </div>

      <div className={step !== 1 ? "block" : "hidden"}>
        <input
          type="hidden"
          name="crop"
          value={JSON.stringify(croppedAreaPixels)}
        />
        <input type="hidden" name="ratio" value={ratio.toString()} />
        <div className="w-full h-[65vh] relative rounded-xl overflow-hidden">
          <Cropper
            image={previewURL}
            crop={crop}
            zoom={zoom}
            aspect={ratio}
            onCropChange={(crop) => {
              // Fix for behvaiour after library update
              // Of x and y values becoming NaN after switching to the crop 2nd time
              if(isNaN(crop.x) || isNaN(crop.y)) {
                setCrop({x: 0, y: 0});
                return;
              }
              setCrop(crop);
            }}
            onCropComplete={onCropComplete}
            onCropAreaChange={() => setHorizontalLine()}
            onZoomChange={setZoom}
            zoomSpeed={0.07}
          />
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translateX(-50%)",
              height: "1px",
              backgroundColor: "rgba(255, 255, 255, 0.5)",
              zIndex: 10,
              pointerEvents: "none",
              width: `${lineWidth}px`,
            }}
          />
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translateY(-50%)",
              width: "1px",
              backgroundColor: "rgba(255, 255, 255, 0.5)",
              zIndex: 10,
              pointerEvents: "none",
              height: `${lineHeight}px`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
