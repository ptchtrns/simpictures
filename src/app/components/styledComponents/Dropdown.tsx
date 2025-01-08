"use client";

import React, {
  Dispatch,
  forwardRef,
  MouseEvent,
  ReactNode,
  SetStateAction,
} from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { IconDefinition } from "@fortawesome/fontawesome-svg-core";

// prettier-ignore
export const StyledDropwdownMenu = forwardRef<
  HTMLDivElement,
  {
    children: ReactNode;
    showMenu: boolean;
    setShowMenu: Dispatch<SetStateAction<boolean>>;
    top?: string;
  }
>(({ children, showMenu, setShowMenu, top }, ref) => { /* eslint-disable-line @typescript-eslint/no-unused-vars */
  return (
    <>
      <div
        {...(ref && { ref })}
        id="userMenu"
        className={`absolute ${
          top ? "top-" + top : "top-16"
        } right-0 w-64 backdrop-blur-3xl bg-bw6/[.92] dark:bg-bw0/[.92] with-border with-rounded overflow-hidden p-1.5 z-10 ${
          showMenu ? "" : "hidden"
        }`}
      >
        {children}
      </div>
    </>
  );
});
StyledDropwdownMenu.displayName = "StyledDropwdownMenu";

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
          "w-full block px-3 py-2 relative active:bg-bw5 dark:active:bg-bw2 with-rounded text-color-secondary text-left " +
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
          "w-full block px-3 py-2 relative active:bg-bw5 dark:active:bg-bw2 with-rounded text-color-secondary text-left " +
          className
        }
      >
        <FontAwesomeIcon icon={icon} className="text-sm" />{" "}
        <span className="absolute left-10">{text}</span>
      </button>
    </>
  );
}
