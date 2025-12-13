"use client";

import { forwardRef, MouseEvent } from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { IconDefinition } from "@fortawesome/fontawesome-svg-core";

export function RoundedButtonLink({
  href,
  icon,
  className,
  contrast,
  isExternal,
  onClick,
}: {
  href: string;
  icon: IconDefinition;
  className?: string;
  contrast?: boolean;
  isExternal?: boolean;
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
}) {
  return (
    <>
      <Link
        href={href}
        className={`block rounded-full w-10 h-10 relative text-sp-gray-500 dark:text-sp-gray-400 hover:text-sp-gray-900 dark:hover:text-sp-gray-300 group-hover:text-sp-gray-900 dark:group-hover:text-sp-gray-300 align-top outline-hidden border border-sp-gray-200 dark:border-sp-gray-600 active:border-sp-gray-300 dark:active:border-sp-gray-400 focus-visible:ring-3 ${
          contrast ? "bg-white hover:bg-white dark:bg-sp-gray-700 dark:hover:bg-sp-gray-700" : "bg-sp-gray-100 hover:bg-sp-gray-100 dark:bg-sp-gray-800 dark:hover:bg-sp-gray-800"
        } ${className}`}
        onClick={onClick}
        {...(isExternal
          ? { target: "_blank", rel: "noopener noreferrer" }
          : {})}
      >
        <FontAwesomeIcon
          icon={icon}
          className="text-lg absolute left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2"
        />
      </Link>
    </>
  );
}

export function RoundedButtonDiv({
  icon,
  className,
  contrast,
}: {
  icon: IconDefinition;
  className?: string;
  contrast?: boolean;
}) {
  return (
    <>
      <div
        className={`rounded-full w-10 h-10 relative text-sp-gray-500 dark:text-sp-gray-400 hover:text-sp-gray-900 dark:hover:text-sp-gray-300 group-hover:text-sp-gray-900 dark:group-hover:text-sp-gray-300 align-top outline-hidden border border-sp-gray-200 dark:border-sp-gray-600 active:border-sp-gray-300 dark:active:border-sp-gray-400 focus-visible:ring-3 ${
          contrast ? "bg-white hover:bg-white dark:bg-sp-gray-700 dark:hover:bg-sp-gray-700" : "bg-sp-gray-100 hover:bg-sp-gray-100 dark:bg-sp-gray-800 dark:hover:bg-sp-gray-800"
        } ${className}`}
      >
        <FontAwesomeIcon
          icon={icon}
          className="text-lg absolute left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2"
        />
      </div>
    </>
  );
}

export const RoundedButton = forwardRef<
  HTMLButtonElement,
  {
    icon: IconDefinition;
    onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
    className?: string;
    submit?: boolean;
    contrast?: boolean;
  }
>(({ icon, onClick, className, submit, contrast }, ref) => {
  return (
    <>
      <button
        ref={ref}
        onClick={onClick}
        type={submit ? "submit" : "button"}
        className={`cursor-pointer rounded-full w-10 h-10 relative text-sp-gray-500 dark:text-sp-gray-400 hover:text-sp-gray-900 dark:hover:text-sp-gray-300 group-hover:text-sp-gray-900 dark:group-hover:text-sp-gray-300 align-top outline-hidden border border-sp-gray-200 dark:border-sp-gray-600 active:border-sp-gray-300 dark:active:border-sp-gray-400 focus-visible:ring-3 ${
          contrast ? "bg-white hover:bg-white dark:bg-sp-gray-700 dark:hover:bg-sp-gray-700" : "bg-sp-gray-100 hover:bg-sp-gray-100 dark:bg-sp-gray-800 dark:hover:bg-sp-gray-800"
        } ${className}`}
      >
        <FontAwesomeIcon
          icon={icon}
          className="text-lg absolute left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2"
        />
      </button>
    </>
  );
});
RoundedButton.displayName = "RoundedButton";

export const SmallRoundedButton = forwardRef<
  HTMLButtonElement,
  {
    icon: IconDefinition;
    onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
    className?: string;
    submit?: boolean;
    contrast?: boolean;
  }
>(({ icon, onClick, className, submit, contrast }, ref) => {
  return (
    <>
      <button
        ref={ref}
        onClick={onClick}
        type={submit ? "submit" : "button"}
        className={`rounded-full w-8 h-8 relative text-sp-gray-500 dark:text-sp-gray-400 hover:text-sp-gray-900 dark:hover:text-sp-gray-300 group-hover:text-sp-gray-900 dark:group-hover:text-sp-gray-300 align-top outline-hidden border border-sp-gray-200 dark:border-sp-gray-600 active:border-sp-gray-300 dark:active:border-sp-gray-400 focus-visible:ring-3 ${
          contrast ? "bg-white hover:bg-white dark:bg-sp-gray-700 dark:hover:bg-sp-gray-700" : "bg-sp-gray-100 hover:bg-sp-gray-100 dark:bg-sp-gray-800 dark:hover:bg-sp-gray-800"
        } ${className}`}
      >
        <FontAwesomeIcon
          icon={icon}
          className="text-sm absolute left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2"
        />
      </button>
    </>
  );
});
SmallRoundedButton.displayName = "SmallRoundedButton";

export function SmallRoundedButtonLink({
  href,
  icon,
  onClick,
  className,
  contrast,
}: {
  href: string;
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
  icon: IconDefinition;
  className?: string;
  contrast?: boolean;
}) {
  return (
    <>
      <Link
        href={href}
        className={`cursor-pointer rounded-full w-8 h-8 relative text-sp-gray-500 dark:text-sp-gray-400 hover:text-sp-gray-900 dark:hover:text-sp-gray-300 group-hover:text-sp-gray-900 dark:group-hover:text-sp-gray-300 align-top outline-hidden border border-sp-gray-200 dark:border-sp-gray-600 active:border-sp-gray-300 dark:active:border-sp-gray-400 focus-visible:ring-3 ${
          contrast ? "bg-white hover:bg-white dark:bg-sp-gray-700 dark:hover:bg-sp-gray-700" : "bg-sp-gray-100 hover:bg-sp-gray-100 dark:bg-sp-gray-800 dark:hover:bg-sp-gray-800"
        } ${className}`}
        onClick={onClick}
      >
        <FontAwesomeIcon
          icon={icon}
          className="text-sm absolute left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2"
        />
      </Link>
    </>
  );
}

export function SmallRoundedButtonDiv({
  icon,
  className,
  contrast,
}: {
  icon: IconDefinition;
  className?: string;
  contrast?: boolean;
}) {
  return (
    <>
      <div
        className={`rounded-full w-8 h-8 relative text-sp-gray-500 dark:text-sp-gray-400 hover:text-sp-gray-900 dark:hover:text-sp-gray-300 group-hover:text-sp-gray-900 dark:group-hover:text-sp-gray-300 align-top outline-hidden border border-sp-gray-200 dark:border-sp-gray-600 active:border-sp-gray-300 dark:active:border-sp-gray-400 focus-visible:ring-3 ${
          contrast ? "bg-white hover:bg-white dark:bg-sp-gray-700 dark:hover:bg-sp-gray-700" : "bg-sp-gray-100 hover:bg-sp-gray-100 dark:bg-sp-gray-800 dark:hover:bg-sp-gray-800"
        } ${className}`}
      >
        <FontAwesomeIcon
          icon={icon}
          className="text-sm absolute left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2"
        />
      </div>
    </>
  );
}
