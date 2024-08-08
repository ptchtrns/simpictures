"use client"

import { ReactNode } from "react"
import { StyledButton } from "./styledComponents/StyledButton";
import { faXmark } from "@fortawesome/free-solid-svg-icons";

interface ModalProps {
  children: ReactNode;
  isOpen: boolean;
  onClose?: () => void;
}

export default function Modal ({ children, isOpen, onClose }: ModalProps) {
  if (!isOpen) {
    return null;
  }

  return (
    <div className={`fixed flex justify-center items-center w-full h-screen bg-black/70 top-0 left-0 z-20`}>
      <dialog open className="block-element p-6 flex flex-col">
        {children}
        <StyledButton icon={faXmark} onClick={onClose} text="Close" className="mt-4 dark:text-white" />
      </dialog>
    </div>
  );
}