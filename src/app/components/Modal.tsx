"use client";

import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  Dispatch,
  MouseEvent,
  ReactNode,
  SetStateAction,
  useEffect,
} from "react";

interface ModalProps {
  children: ReactNode;
  isOpen: boolean;
  setIsOpen: Dispatch<SetStateAction<boolean>>;
  mode?: "react" | "css";
  fullHeight?: boolean;
  closeOnOutsideClick?: boolean;
  isNarrow?: boolean;
  withCloseButton?: boolean;
}

export default function Modal({
  children,
  isOpen,
  setIsOpen,
  mode = "react",
  fullHeight = false,
  closeOnOutsideClick = true,
  isNarrow = false,
  withCloseButton = false,
}: ModalProps) {
  useEffect(() => {
    // Disable body scroll when the modal is open
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      // Cleanup when the component is unmounted
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  useEffect(() => {
    const escTrigger = (event: KeyboardEvent) => {
      if (closeOnOutsideClick && event.key === "Escape") setIsOpen(false);
    };

    window.addEventListener("keydown", escTrigger);

    return () => window.removeEventListener("keydown", escTrigger);
  }, [closeOnOutsideClick, setIsOpen]);

  if (!isOpen && mode === "react") return null;

  return (
    <div
      className={`fixed flex justify-center items-center ${!fullHeight && "pt-8 pb-20"} overflow-y-scroll w-full h-screen bg-black/70 top-0 left-0 z-20 ${mode === "css" && !isOpen && "hidden"} backdrop-blur-lg`}
      onClick={() => {
        if (closeOnOutsideClick) setIsOpen(false);
      }}
    >
      <div
        className={`relative backdrop-blur-3xl my-auto bg-bw6/[.92] dark:bg-bw0/[.92] with-border with-rounded overflow-hidden mx-3 sm:mx-14 ${isNarrow ? "md:w-[560px] md:mx-auto" : "md:mx-32 xl:mx-52 2xl:w-[1180px] 2xl:mx-auto"} w-full p-6 ${fullHeight ? "h-3/4 md:h-1/2" : ""} flex flex-col`}
        onClick={(e: MouseEvent<HTMLDivElement>) => e.stopPropagation()}
      >
        {withCloseButton && (
          <button
            className="absolute top-0 right-0 p-4 dark:text-white text-xl opacity-70"
            onClick={() => setIsOpen(false)}
          >
            <FontAwesomeIcon icon={faXmark} />
          </button>
        )}
        {children}
      </div>
    </div>
  );
}
