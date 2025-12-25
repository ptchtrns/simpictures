"use client";

import { faXmark } from "@fortawesome/free-solid-svg-icons";
import {
  Dispatch,
  MouseEvent,
  ReactNode,
  SetStateAction,
  useContext,
  useEffect,
} from "react";
import { ModalContext } from "./ModalWrapper";
import { RoundedButton } from "./RoundedButton";
import ModalBackground from "./ModalBackground";
import BlockElement from "./BlockElement";
import clsx from "clsx";
import { twMerge } from "tailwind-merge";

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
  backgroundVisible?: boolean;
  onCloseByUser?: () => void;
  swipeHandlers?: any /* eslint-disable-line @typescript-eslint/no-explicit-any */;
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
  backgroundVisible = true,
  onCloseByUser,
  swipeHandlers,
}: ModalProps) {
  const { incrementModals, decrementModals } = useContext(ModalContext);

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
      if (closeOnOutsideClick && event.key === "Escape") {
        onCloseByUser?.();
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", escTrigger);

    return () => window.removeEventListener("keydown", escTrigger);
  }, [closeOnOutsideClick, setIsOpen, onCloseByUser]);

  return (
    <ModalBackground
      isOpen={isOpen}
      setIsOpen={setIsOpen}
      closeOnOutsideClick
      fullHeight={fullHeight}
      backgroundVisible={backgroundVisible}
      mode={mode}
      onCloseByUser={onCloseByUser}
      swipeHandlers={swipeHandlers}
    >
      <BlockElement
        className={twMerge(
          clsx(
            "relative my-auto overflow-hidden w-full flex flex-col mx-3 sm:mx-14",
            {
              "backdrop-blur-3xl bg-sp-gray-100/92 dark:bg-sp-gray-900/92 p-6": !isPicture,
              "md:w-140 md:mx-auto": isNarrow,
              "h-3/4 md:h-1/2": fullHeight,
            },
            !isNarrow &&
              clsx(
                "md:mx-32 xl:mx-52",
                isPicture
                  ? "2xl:w-325 2xl:mx-auto"
                  : "2xl:w-295 2xl:mx-auto"
              )
          )
        )}
        onClick={(e: MouseEvent<HTMLDivElement>) => e.stopPropagation()}
      >
        {withCloseButton && (
          <div className="block absolute top-3 right-3 z-20">
            <RoundedButton
              icon={faXmark}
              onClick={() => {
                onCloseByUser?.();
                setIsOpen(false);
              }}
            />
          </div>
        )}
        {children}
      </BlockElement>
    </ModalBackground>
  );
}
