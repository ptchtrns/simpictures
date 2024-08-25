"use client"

import { ReactNode } from "react"
import { StyledButton } from "./styledComponents/StyledButton";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { RoundedButton } from "./styledComponents/RoundedButton";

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
      <div className="flex flex-col">
        <div className="w-full mb-4 flex justify-end"><RoundedButton icon={faXmark} onClick={onClose} /></div>
        <div className="block-element p-6 with-border">
          {children}
        </div>
      </div>
    </div>
  );
}