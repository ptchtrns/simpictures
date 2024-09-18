"use client"

import { ReactNode } from "react"
import { StyledButton } from "./styledComponents/StyledButton";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { RoundedButton } from "./styledComponents/RoundedButton";

interface ModalProps {
  children: ReactNode;
  isOpen: boolean;
}

export default function Modal ({ children, isOpen }: ModalProps) {
  if (!isOpen) return null;
  return (
    <div className={`fixed flex justify-center items-center w-full h-screen bg-black/70 top-0 left-0 z-20`}>
      <div className="block-element p-6 with-border">
        {children}
      </div>
    </div>
  );
}