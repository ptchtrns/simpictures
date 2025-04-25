"use client";

import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  Dispatch,
  MouseEvent,
  ReactNode,
  SetStateAction,
  useContext,
  useEffect,
  useRef,
} from "react";
import { ModalContext } from "./ModalWrapper";

interface ModalProps {
  children: ReactNode;
  isOpen: boolean;
  setIsOpen: Dispatch<SetStateAction<boolean>>;
  mode?: "react" | "css";
  fullHeight?: boolean;
  closeOnOutsideClick?: boolean;
  isNarrow?: boolean;
  withCloseButton?: boolean;
  isPicture?: boolean;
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
  isPicture = false,
}: ModalProps) {
  const { incrementModals, decrementModals } = useContext(ModalContext);
  const firstUpdate = useRef(true);

  useEffect(() => {
    if (firstUpdate.current) {
      firstUpdate.current = false;
      return;
    }
    if (isOpen) {
      incrementModals();
    } else {
      decrementModals();
    }
  }, [isOpen, incrementModals, decrementModals]);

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
        className={`relative my-auto ${!isPicture && "backdrop-blur-3xl bg-bw6/[.92] dark:bg-bw0/[.92] with-border with-rounded p-6"} overflow-hidden mx-3 sm:mx-14 ${isNarrow ? "md:w-[560px] md:mx-auto" : `md:mx-32 xl:mx-52 ${isPicture ? "2xl:w-[1300px] 2xl:mx-auto" : "2xl:w-[1180px] 2xl:mx-auto"}`} w-full ${fullHeight ? "h-3/4 md:h-1/2" : ""} flex flex-col`}
        onClick={(e: MouseEvent<HTMLDivElement>) => e.stopPropagation()}
      >
        {withCloseButton && (
          <button
            className="absolute top-0 right-2 p-4 dark:text-white text-2xl opacity-70 z-20"
            style={{ filter: "drop-shadow(4px 4px 8px rgba(0, 0, 0, 0.8))" }}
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
