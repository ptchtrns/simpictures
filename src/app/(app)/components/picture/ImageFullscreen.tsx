import { Dispatch, SetStateAction, useContext, useEffect, useRef, useState } from "react";
import ImageDisplay from "./ImageDisplay";
import { ModalContext } from "@/app/components/ModalWrapper";

const ImageFullscreen = ({
  fullscreen,
  setFullscreen,
  image,
  alt,
  aspectRatio,
  previewHash,
}: {
  fullscreen: boolean;
  setFullscreen: Dispatch<SetStateAction<boolean>>;
  image: string;
  alt: string;
  aspectRatio: string;
  previewHash: string;
}) => {
  const { incrementModals, decrementModals } = useContext(ModalContext);
  const firstUpdate = useRef(true);
  const [isDragging, setIsDragging] = useState(false);
  const [isDragActive, setIsDragActive] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const imageRef = useRef<HTMLDivElement>(null);
  const [fullscreenScale, setFullscreenScale] = useState(1);

  const handleWheel = (e: WheelEvent) => {
    e.preventDefault();
    setFullscreenScale((prevScale) =>
      Math.max(1, prevScale + e.deltaY * -0.0002),
    );
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - dragOffset.x, y: e.clientY - dragOffset.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      setDragOffset({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
      setIsDragActive(true);
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setTimeout(() => setIsDragActive(false), 100);
  };

  useEffect(() => {
    if (firstUpdate.current) {
      firstUpdate.current = false;
      return;
    }
    // Disable body scroll when the modal is open
    if (fullscreen) {
      incrementModals();
    } else {
      decrementModals();
    }
  }, [fullscreen, incrementModals, decrementModals]);

  useEffect(() => {
    const escTrigger = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFullscreen(false);
    };

    window.addEventListener("keydown", escTrigger);

    return () => window.removeEventListener("keydown", escTrigger);
  }, [setFullscreen]);

  useEffect(() => {
    if (fullscreen) {
      window.addEventListener("wheel", handleWheel, { passive: false });
    } else {
      window.removeEventListener("wheel", handleWheel);

      setDragOffset({ x: 0, y: 0 });
      setFullscreenScale(1);
    }

    return () => {
      window.removeEventListener("wheel", handleWheel);
    };
  }, [fullscreen]);

  return (
    <>
      {fullscreen && (
        <div
          className={`fixed top-0 right-0 bottom-0 left-0 bg-black/70 backdrop-blur-lg z-[20] cursor-pointer flex justify-center items-center overflow-hidden`}
          onClick={() => {
            if (!isDragActive) setFullscreen(false);
          }}
        >
          <div
            ref={imageRef}
            style={{
              width: `calc(${aspectRatio}*80vh)`,
              maxWidth: "98vw",
              transform: `scale(${fullscreenScale}) translate(${dragOffset.x}px, ${dragOffset.y}px)`,
              cursor: isDragging ? "grabbing" : "grab",
            }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          >
            <ImageDisplay
              image={image}
              alt={alt}
              aspectRatio={aspectRatio}
              previewHash={previewHash}
              draggable={false}
            />
          </div>
        </div>
      )}
    </>
  );
};

export default ImageFullscreen;
