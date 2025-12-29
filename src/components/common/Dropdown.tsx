"use client";

import {
  Dispatch,
  MouseEvent,
  ReactNode,
  Ref,
  SetStateAction,
} from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { IconDefinition } from "@fortawesome/fontawesome-svg-core";

export const StyledDropwdownMenu = (
  {
    children,
    showMenu,
    setShowMenu, // eslint-disable-line @typescript-eslint/no-unused-vars
    ref
  }: {
    children: ReactNode;
    showMenu: boolean;
    setShowMenu: Dispatch<SetStateAction<boolean>>;
    ref: Ref<HTMLDivElement>;
  }) => {
  return (
    <div
      {...(ref && { ref })}
      id="userMenu"
      className={`shadow absolute top-[calc(100%+0.5rem)] right-0 w-64 backdrop-blur-3xl bg-sp-gray-100/92 dark:bg-sp-gray-900/92 outline-hidden border border-sp-gray-200 dark:border-sp-gray-600 rounded-xl overflow-hidden p-1.5 z-20 ${
        showMenu ? "animate-fade-in-down" : "hidden"
      }`}
    >
      {children}
    </div>
  );
};

export function StyledDropdownMenuLinkOption({
  showMenu,
  setShowMenu,
  href,
  external,
  icon,
  text,
  className,
  download,
  onClick,
}: {
  showMenu: boolean;
  setShowMenu: Dispatch<SetStateAction<boolean>>;
  href: string;
  external?: boolean;
  icon: IconDefinition;
  text: string;
  className?: string;
  download?: boolean;
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
}) {
  return (
    <>
      <Link
        onClick={(e) => {
          setShowMenu(!showMenu);
          if (onClick) onClick(e);
        }}
        href={href}
        {...(external && { target: "_blank", rel: "noopener noreferrer" })}
        className={
          "w-full block px-3 py-2 relative active:bg-sp-gray-200 dark:active:bg-sp-gray-500 rounded-xl text-sp-gray-500 dark:text-sp-gray-400 text-left " +
          className
        }
        download={download}
      >
        <FontAwesomeIcon icon={icon} className="text-sm" />{" "}
        <span className="absolute left-10">{text}</span>
      </Link>
    </>
  );
}

export function StyledDropdownMenuButtonOption({
  showMenu,
  setShowMenu,
  onClick,
  icon,
  text,
  className,
}: {
  showMenu: boolean;
  setShowMenu?: Dispatch<SetStateAction<boolean>>;
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  icon: IconDefinition;
  text: string;
  className?: string;
}) {
  return (
    <>
      <button
        onClick={(e) => {
          if (setShowMenu) setShowMenu(!showMenu);
          if (onClick) onClick(e);
        }}
        className={
          "w-full block px-3 py-2 relative active:bg-sp-gray-200 dark:active:bg-sp-gray-500 rounded-xl text-sp-gray-500 dark:text-sp-gray-400 text-left " +
          className
        }
      >
        <FontAwesomeIcon icon={icon} className="text-sm" />{" "}
        <span className="absolute left-10">{text}</span>
      </button>
    </>
  );
}
