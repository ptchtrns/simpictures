"use client";

import { faXmark } from "@fortawesome/free-solid-svg-icons";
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
import { RoundedButton } from "./styledComponents/RoundedButton";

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
  onOpen?: () => void;
  onClose?: () => void;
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
  onOpen = () => {},
  onClose = () => {},
}: ModalProps) {
  const { incrementModals, decrementModals, modalsCount } = useContext(ModalContext);

  const modalRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let wasOpen = false;
  
    if (isOpen) {
      wasOpen = true;
      onOpen();
      incrementModals();
    }
  
    return () => {
      if (wasOpen) {
        onClose();
        decrementModals();
      }
    };
  }, [isOpen, incrementModals, decrementModals, onClose, onOpen]);

  useEffect(() => {
    const escTrigger = (event: KeyboardEvent) => {
      if (closeOnOutsideClick && event.key === "Escape") setIsOpen(false);
    };

    window.addEventListener("keydown", escTrigger);

    return () => window.removeEventListener("keydown", escTrigger);
  }, [closeOnOutsideClick, setIsOpen]);

  useEffect(() => {
    if(modalsCount > 1 && modalRef.current && modalRef.current.querySelector(".simpictures-modal")) {
      // Disable scroll for modalRef when multiple modals are open
      modalRef.current.style.overflowY = "hidden";
      modalRef.current.scrollTop = 0;
    } else if(modalsCount <= 1 && modalRef.current) {
      // Enable scroll for modalRef when no or one modal is open
      modalRef.current.style.overflowY = "auto";
    }
  }, [modalsCount])

  if (!isOpen && mode === "react") return null;

  return (
    <div
      className={`simpictures-modal fixed flex justify-center items-center ${!fullHeight && "pt-8 pb-20"} overflow-y-scroll w-full h-screen bg-black/70 top-0 left-0 z-20 ${mode === "css" && !isOpen && "hidden"} backdrop-blur-lg`}
      onClick={() => {
        if (closeOnOutsideClick) setIsOpen(false);
      }}
      ref={modalRef}
    >
      <div
        className={`relative my-auto ${!isPicture && "backdrop-blur-3xl bg-bw6/[.92] dark:bg-bw0/[.92] with-border with-rounded p-6"} overflow-hidden mx-3 sm:mx-14 ${isNarrow ? "md:w-[560px] md:mx-auto" : `md:mx-32 xl:mx-52 ${isPicture ? "2xl:w-[1300px] 2xl:mx-auto" : "2xl:w-[1180px] 2xl:mx-auto"}`} w-full ${fullHeight ? "h-3/4 md:h-1/2" : ""} flex flex-col`}
        onClick={(e: MouseEvent<HTMLDivElement>) => e.stopPropagation()}
      >
        {withCloseButton && (
          <div className="block absolute top-3 right-3 z-20">
            <RoundedButton 
              icon={faXmark}
              onClick={() => setIsOpen(false)}
              />
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
