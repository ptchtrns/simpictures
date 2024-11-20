"use client";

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
  stretchHeight?: boolean;
  closeOnOutsideClick?: boolean;
}

export default function Modal({
  children,
  isOpen,
  setIsOpen,
  mode = "react",
  stretchHeight = false,
  closeOnOutsideClick = true,
}: ModalProps) {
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
      className={`fixed flex justify-center items-center w-full h-screen bg-black/70 top-0 left-0 z-20 ${mode === "css" && !isOpen && "hidden"} backdrop-blur-lg`}
      onClick={() => {
        if (closeOnOutsideClick) setIsOpen(false);
      }}
    >
      <div
        className={`backdrop-blur-3xl bg-bw6/[.92] dark:bg-bw0/[.92] with-border with-rounded overflow-hidden mx-3 sm:mx-14 md:mx-32 xl:mx-52 2xl:mx-auto 2xl:w-[1180px] w-full p-6 ${stretchHeight ? "h-3/4 md:h-1/2" : "max-h-[calc(100vh-140px)] xl:max-h-3/4 "} flex flex-col`}
        onClick={(e: MouseEvent<HTMLDivElement>) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}
