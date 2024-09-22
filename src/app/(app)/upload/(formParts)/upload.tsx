"use client"

import { faCloudArrowUp } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import React, { useRef, useContext, useEffect, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import Cropper from 'react-easy-crop'
import { UploadContext } from '../form'

export default function UploadPart(){

  const [file, setFile] = useState("")

  const { step, setStep, ratio, setRatio, previewURL, setPreviewURL, croppedAreaPixels, setCroppedAreaPixels, acceptedFile, setAcceptedFile } = useContext(UploadContext)

  const [crop, setCrop] = useState<{x: number, y: number}>({ x: 0, y: 0 })
  const [zoom, setZoom] = useState<number>(1)

  const inputRef = useRef<HTMLInputElement | null>(null);

  const onDrop = (files: File[]) => {
    if (files && files.length > 0) {
      setPreviewURL(URL.createObjectURL(files[0]))
      setAcceptedFile(files[0])
      setStep(2)
    }
  }

  const {
    acceptedFiles,
    fileRejections,
    getRootProps,
    getInputProps
  } = useDropzone({
    accept: {
      'image/jpeg': [],
      'image/png': []
    },
    multiple: false,
    onDrop, // Ensure the dropzone calls this on file drop
    useFsAccessApi: false
  });

  useEffect(() => {
    if(acceptedFiles[0]){ // if there is a new file
      setPreviewURL(URL.createObjectURL(acceptedFiles[0]))
      setAcceptedFile(acceptedFiles[0]);
      setStep(2)
    }else{ // if there is no new file
      setStep(1)
      setPreviewURL("");
      setFile("")
      setCroppedAreaPixels({
        width: 0,
        height: 0,
        x: 0,
        y: 0,
      });
      setCrop({ x: 0, y: 0 });
      setZoom(1);
    }
  }, [acceptedFiles, setAcceptedFile, setCroppedAreaPixels, setPreviewURL, setStep])

  useEffect(() => {
    const handlePasteFile = (event: ClipboardEvent) => {
      if (event.clipboardData?.files.length) {
        const files = Array.from(event.clipboardData.files);
        onDrop(files); // Use onDrop to handle pasted files
      }
    };

    document.addEventListener("paste", handlePasteFile);

    return () => {
      document.removeEventListener("paste", handlePasteFile);
    };
  }, [onDrop]);

  const onCropComplete = (croppedArea: any, croppedAreaPixels: any) => {
    if(croppedAreaPixels && !isNaN(croppedAreaPixels.width)){ // check if not null and if numbers are actually inside the object
      setCroppedAreaPixels(croppedAreaPixels)
    }
  }

  const handleFileAccessAPI = async () => {
    try {
      // Check if FS Access API is supported
      if ('showOpenFilePicker' in window) {
        const [fileHandle] = await (window.showOpenFilePicker as any)({
          types: [
            {
              description: 'Images',
              accept: {
                'image/*': ['.png', '.jpg', '.jpeg'],
              },
            },
          ],
          excludeAcceptAllOption: true,
          multiple: false,
        });
        
        const file = await fileHandle.getFile();
        onDrop([file]); // Use react-dropzone's onDrop to handle the file
      } else {
        console.warn("FS Access API not supported");
        // Fallback to regular file input click
        inputRef.current?.click();
      }
    } catch (error) {
      console.error('Error accessing file:', error);
    }
  };

  return(
    <div>
      <div className={step === 1 ? "block" : "hidden"}>
        <div {...getRootProps()} onClick={handleFileAccessAPI}>
          <input {...getInputProps()} name="file" ref={inputRef} />
          <div className="h-[calc(85vh-5rem)] rounded-[11px] flex justify-center items-center flex-col hover:bg-bw5 dark:hover:bg-bw2 cursor-pointer">
            <div><FontAwesomeIcon icon={faCloudArrowUp} className="h-24 mb-2" /></div>
            <div>Drag and drop or click here to upload a picture</div>
          </div>
        </div>
      </div>
      <div className={step !== 1 ? "block" : "hidden"}>
        <input type="hidden" name="crop" value={JSON.stringify(croppedAreaPixels)} />
        <input type="hidden" name="ratio" value={ratio.toString()} />
        <div className="w-full h-[65vh] relative rounded-xl overflow-hidden">
          <Cropper
            image={previewURL}
            crop={crop}
            zoom={zoom}
            aspect={ratio}
            onCropChange={setCrop}
            onCropComplete={onCropComplete}
            onZoomChange={setZoom}
            zoomSpeed={0.08}
          />
        </div>
      </div>
    </div>
  )
}