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
        } right-0 w-48 border border-bw5 dark:border-bw2 rounded-xl overflow-hidden z-10 ${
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
}: {
  showMenu: boolean;
  setShowMenu: Dispatch<SetStateAction<boolean>>;
  href: string;
  external?: boolean;
  icon: IconDefinition;
  text: string;
  className?: string;
}) {
  return (
    <>
      <Link
        onClick={() => setShowMenu(!showMenu)}
        href={href}
        {...(external && { target: "_blank", rel: "noopener noreferrer" })}
        className={
          "bg-white hover:bg-bw5 dark:bg-bw1 dark:hover:bg-bw1 w-full block px-3 py-2.5 relative text-bw2 hover:text-bw1 dark:text-bw3 dark:hover:text-bw4 text-left " +
          className
        }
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
  setShowMenu: Dispatch<SetStateAction<boolean>>;
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  icon: IconDefinition;
  text: string;
  className?: string;
}) {
  return (
    <>
      <button
        onClick={(e) => {
          setShowMenu(!showMenu);
          if (onClick) onClick(e);
        }}
        className={
          "bg-white hover:bg-bw5 dark:bg-bw1 dark:hover:bg-bw1 w-full block px-3 py-2.5 relative text-bw2 hover:text-bw1 dark:text-bw3 dark:hover:text-bw4 text-left " +
          className
        }
      >
        <FontAwesomeIcon icon={icon} className="text-sm" />{" "}
        <span className="absolute left-10">{text}</span>
      </button>
    </>
  );
}

export function StyledDropdownMenuFormButtonOption({
  showMenu,
  setShowMenu,
  action,
  icon,
  text,
  className,
}: {
  showMenu: boolean;
  setShowMenu: Dispatch<SetStateAction<boolean>>;
  action: (formData: FormData) => void | Promise<void>;
  icon: IconDefinition;
  text: string;
  className?: string;
}) {
  return (
    <>
      <div
        onClick={() => setShowMenu(!showMenu)}
        className={
          "w-full inline-block text-bw2 hover:text-bw1 dark:text-bw3 dark:hover:text-bw4 " +
          className
        }
      >
        <form action={action}>
          <button
            type="submit"
            className="w-full bg-white dark:bg-bw1 hover:bg-bw5 dark:hover:bg-bw1 block text-start px-3 py-2.5 relative"
          >
            <FontAwesomeIcon icon={icon} className="text-sm" />{" "}
            <span className="absolute left-10">{text}</span>
          </button>
        </form>
      </div>
    </>
  );
}
