import {
  Dispatch,
  SetStateAction,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import ImageDisplay from "./ImageDisplay";
import { ModalContext } from "@/app/components/ModalWrapper";
import { RoundedButton } from "@/app/components/styledComponents/RoundedButton";
import {
  faClose,
  faMagnifyingGlassMinus,
  faMagnifyingGlassPlus,
} from "@fortawesome/free-solid-svg-icons";
import clamp from "@/lib/clamp";
import { AnimatePresence, motion } from "framer-motion";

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
  const { incrementModals, decrementModals, modalsCount } =
    useContext(ModalContext);
  const [isDragging, setIsDragging] = useState(false);
  const [isDragActive, setIsDragActive] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [lastTouchDistance, setLastTouchDistance] = useState<number | null>(
    null,
  );
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const imageRef = useRef<HTMLDivElement>(null);
  const [fullscreenScale, setFullscreenScale] = useState(1);
  const modalRef = useRef<HTMLDivElement | null>(null);

  const handleWheel = (e: WheelEvent) => {
    e.preventDefault();

    const delta = e.deltaY * -0.0007;

    setFullscreenScale((oldScale) => {
      const newScale = clamp(oldScale + delta, 0.9, 2.5);

      setDragOffset((oldOffset) => {
        const scaleChange = newScale / oldScale;
        const mouseX = e.clientX;
        const mouseY = e.clientY;

        let newOffset;

        if (newScale > 1) {
          // zooming in — keep cursor point stationary
          newOffset = {
            x:
              (oldOffset.x - (mouseX - window.innerWidth / 2)) * scaleChange +
              (mouseX - window.innerWidth / 2) * 0.99995,
            y:
              (oldOffset.y - (mouseY - window.innerHeight / 2)) * scaleChange +
              (mouseY - window.innerHeight / 2) * 0.99995,
          };
        } else {
          // zooming out or normal — keep image roughly centered
          newOffset = { x: 0, y: 0 };
        }

        // clamp newOffset so image never leaves viewport
        if (imageRef.current) {
          const rect = imageRef.current.getBoundingClientRect();
          const maxX = Math.max(
            0,
            (rect.width * newScale - window.innerWidth) / 2,
          );
          const maxY = Math.max(
            0,
            (rect.height * newScale - window.innerHeight) / 2,
          );
          newOffset.x = clamp(newOffset.x, -maxX, maxX);
          newOffset.y = clamp(newOffset.y, -maxY, maxY);
        }

        return newOffset;
      });

      return newScale;
    });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - dragOffset.x, y: e.clientY - dragOffset.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      const newOffset = {
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y,
      };
      if (imageRef.current) {
        const rect = imageRef.current.getBoundingClientRect();
        const maxX = Math.max(
          0,
          (rect.width * fullscreenScale - window.innerWidth) / 2,
        );
        const maxY = Math.max(
          0,
          (rect.height * fullscreenScale - window.innerHeight) / 2,
        );
        newOffset.x = clamp(newOffset.x, -maxX, maxX);
        newOffset.y = clamp(newOffset.y, -maxY, maxY);
      }
      setDragOffset(newOffset);
      setIsDragActive(true);
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setTimeout(() => setIsDragActive(false), 100);
  };

  useEffect(() => {
    let wasFullscreen = false;

    if (fullscreen) {
      wasFullscreen = true;
      incrementModals();
    }

    return () => {
      if (wasFullscreen) {
        decrementModals();
      }
    };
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

  const getDistance = (touches: TouchList) => {
    const [touch1, touch2] = [touches[0], touches[1]];
    return Math.hypot(
      touch2.clientX - touch1.clientX,
      touch2.clientY - touch1.clientY,
    );
  };

  const handleTouchEnd = (e: TouchEvent) => {
    if (e.touches.length < 2) setLastTouchDistance(null);
    if (e.touches.length === 0) {
      setIsDragging(false);
      setTimeout(() => setIsDragActive(false), 100);
    }
  };

  useEffect(() => {
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        setLastTouchDistance(getDistance(e.touches));
      } else if (e.touches.length === 1) {
        const touch = e.touches[0];
        setIsDragging(true);
        setDragStart({
          x: touch.clientX - dragOffset.x,
          y: touch.clientY - dragOffset.y,
        });
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        const distance = getDistance(e.touches);
        if (lastTouchDistance) {
          const scaleChange = distance / lastTouchDistance;
          setFullscreenScale((old) => clamp(old * scaleChange, 0.8, 2.5));
        }
        setLastTouchDistance(distance);
      } else if (e.touches.length === 1 && isDragging) {
        const newOffset = {
          x: e.touches[0].clientX - dragStart.x,
          y: e.touches[0].clientY - dragStart.y,
        };
        if (imageRef.current) {
          const rect = imageRef.current.getBoundingClientRect();
          const maxX = Math.max(
            0,
            (rect.width * fullscreenScale - window.innerWidth) / 2,
          );
          const maxY = Math.max(
            0,
            (rect.height * fullscreenScale - window.innerHeight) / 2,
          );
          newOffset.x = clamp(newOffset.x, -maxX, maxX);
          newOffset.y = clamp(newOffset.y, -maxY, maxY);
        }
        setDragOffset(newOffset);
        setIsDragActive(true);
      }
    };

    if (fullscreen) {
      window.addEventListener("touchstart", handleTouchStart, {
        passive: false,
      });
      window.addEventListener("touchmove", handleTouchMove, { passive: false });
      window.addEventListener("touchend", handleTouchEnd);
    } else {
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
      setFullscreenScale(1);
      setDragOffset({ x: 0, y: 0 });
    }
    return () => {
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
    };
  }, [
    fullscreen,
    lastTouchDistance,
    isDragging,
    dragStart,
    dragOffset.x,
    dragOffset.y,
    fullscreenScale,
  ]);

  useEffect(() => {
    if (
      modalsCount > 1 &&
      modalRef.current &&
      modalRef.current.querySelector(".simpictures-modal")
    ) {
      // Disable scroll for modalRef when multiple modals are open
      modalRef.current.style.overflowY = "hidden";
      modalRef.current.scrollTop = 0;
    } else if (modalsCount <= 1 && modalRef.current) {
      // Enable scroll for modalRef when no or one modal is open
      modalRef.current.style.overflowY = "auto";
    }
  }, [modalsCount]);

  return (
    <AnimatePresence>
      {fullscreen && (
        <>
          <motion.div
            className="simpictures-modal fixed top-4 right-4 z-[25] flex items-center gap-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.1 }}
            ref={modalRef}
          >
            <RoundedButton
              icon={faMagnifyingGlassMinus}
              onClick={() => {
                setFullscreenScale((oldScale) => {
                  const newScale = clamp(oldScale - 0.2, 0.8, 2.5);

                  setDragOffset((oldOffset) => {
                    if (newScale <= 1) return { x: 0, y: 0 };

                    return {
                      x: oldOffset.x * (newScale / oldScale),
                      y: oldOffset.y * (newScale / oldScale),
                    };
                  });

                  return newScale;
                });
              }}
            />
            <RoundedButton
              icon={faMagnifyingGlassPlus}
              onClick={() => {
                setFullscreenScale((oldScale) => {
                  const newScale = clamp(oldScale + 0.2, 0.8, 2.5);

                  setDragOffset((oldOffset) => {
                    if (newScale <= 1) return { x: 0, y: 0 };

                    return {
                      x: oldOffset.x * (newScale / oldScale),
                      y: oldOffset.y * (newScale / oldScale),
                    };
                  });

                  return newScale;
                });
              }}
            />
            <RoundedButton
              icon={faClose}
              onClick={() => setFullscreen(false)}
            />
          </motion.div>
          <motion.div
            className={`fixed top-0 right-0 bottom-0 left-0 bg-black/70 backdrop-blur-lg z-[20] flex justify-center items-center overflow-hidden select-none`}
            style={{ cursor: isDragging ? "grabbing" : "grab" }}
            onClick={() => {
              if (!isDragActive) setFullscreen(false);
            }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.1 }}
          >
            <div
              ref={imageRef}
              style={{
                width: `calc(${aspectRatio}*80vh)`,
                maxWidth: "98vw",
                transform: `translate(${dragOffset.x / fullscreenScale}px, ${dragOffset.y / fullscreenScale}px) scale(${fullscreenScale})`,
                transition: isDragging ? "none" : "transform 0.1s ease-out",
                touchAction: "none",
              }}
            >
              <ImageDisplay
                image={image}
                alt={alt}
                aspectRatio={aspectRatio}
                previewHash={previewHash}
                draggable={false}
              />
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default ImageFullscreen;
