import { AnimatePresence, motion } from "framer-motion";
import React, { ReactNode, useContext, useEffect, useRef } from "react";
import { ModalContext } from "./ModalWrapper";
import { tabbable } from "tabbable";

interface ModalBackgroundProps {
  isOpen: boolean;
  setIsOpen: (value: boolean) => void;
  closeOnOutsideClick?: boolean;
  fullHeight?: boolean;
  backgroundVisible?: boolean;
  mode?: "css" | "react";
  children?: ReactNode;
  swipeHandlers?: any /* eslint-disable-line @typescript-eslint/no-explicit-any */;
  onCloseByUser?: () => void;
}

const ModalBackground = ({
  isOpen,
  setIsOpen,
  closeOnOutsideClick = true,
  fullHeight = false,
  backgroundVisible = true,
  mode = "react",
  children,
  swipeHandlers,
  onCloseByUser,
}: ModalBackgroundProps) => {
  const { modalsCount } = useContext(ModalContext);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Focus trap
  useEffect(() => {
    if (!isOpen) return;
    const modalNode = scrollRef.current;
    if (!modalNode) return;

    // Save previously focused element
    const previouslyFocused = document.activeElement as HTMLElement;

    // Get all focusable elements inside the modal
    const focusableElements = tabbable(modalNode);

    // Focus first element
    if (focusableElements.length) focusableElements[0].focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Tab") {
        const focusable = tabbable(modalNode);
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }

      if (e.key === "Escape") {
        onCloseByUser?.();
        setIsOpen(false)
      };
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      // Restore previous focus
      previouslyFocused?.focus();
    };
  }, [isOpen, setIsOpen, onCloseByUser]);

  // Scroll management
  useEffect(() => {
    if (!isOpen || !scrollRef.current) return;

    if (
      modalsCount > 1 &&
      scrollRef.current.querySelector(".simpictures-modal")
    ) {
      scrollRef.current.style.overflowY = "hidden";
      scrollRef.current.scrollTop = 0;
    } else {
      scrollRef.current.style.overflowY = "auto";
    }
  }, [isOpen, modalsCount]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div {...swipeHandlers}>
          <motion.div
            key="modal-background"
            className={`simpictures-modal fixed flex justify-center items-center ${
              !fullHeight && "pt-8 pb-20"
            } overflow-y-scroll w-full ${
              backgroundVisible && "bg-black/70 backdrop-blur-lg"
            } h-screen top-0 left-0 z-20 ${mode === "css" && !isOpen && "hidden"}`}
            ref={scrollRef}
            onClick={(e) => {
              if (closeOnOutsideClick && e.target === scrollRef.current) {
                console.log("this does get triggered")
                console.log(onCloseByUser)
                onCloseByUser?.();
                setIsOpen(false);
              }
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.05 }}
            tabIndex={-1} // allow modal itself to be focused
          >
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default ModalBackground;
