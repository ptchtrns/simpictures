"use client";

import { MouseEvent, Ref } from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { twMerge } from "tailwind-merge";
import clsx from "clsx";

type RoundedButtonSize = "sm" | "md";

const sizeClasses: Record<RoundedButtonSize, string> = {
  sm: "size-8",
  md: "size-9.75",
};

const iconSizeClasses: Record<RoundedButtonSize, string> = {
  sm: "text-sm",
  md: "text-lg",
};

const baseClasses =
  "rounded-full relative align-top outline-hidden border focus-visible:ring-3 " +
  "text-sp-gray-500 dark:text-sp-gray-400 " +
  "hover:text-sp-gray-900 dark:hover:text-sp-gray-300 " +
  "group-hover:text-sp-gray-900 dark:group-hover:text-sp-gray-300 " +
  "border-sp-gray-200 dark:border-sp-gray-600 " +
  "active:border-sp-gray-300 dark:active:border-sp-gray-400";

const contrastClasses =
  "bg-white hover:bg-white dark:bg-sp-gray-700 dark:hover:bg-sp-gray-700";

const normalClasses =
  "bg-sp-gray-100 hover:bg-sp-gray-100 dark:bg-sp-gray-800 dark:hover:bg-sp-gray-800";

export function RoundedButtonLink({
  href,
  icon,
  size = "md",
  className,
  contrast,
  isExternal,
  onClick,
}: {
  href: string;
  icon: IconDefinition;
  size?: RoundedButtonSize;
  className?: string;
  contrast?: boolean;
  isExternal?: boolean;
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
}) {
  return (
    <Link
      href={href}
      className={twMerge(
        clsx(
          baseClasses,
          sizeClasses[size],
          contrast ? contrastClasses : normalClasses,
          className
        )
      )}
      onClick={onClick}
      {...(isExternal
        ? { target: "_blank", rel: "noopener noreferrer" }
        : {})}
    >
      <FontAwesomeIcon
        icon={icon}
        className={clsx(
          iconSizeClasses[size],
          "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        )}
      />
    </Link>
  );
}

export function RoundedButtonDiv({
  icon,
  size = "md",
  className,
  contrast,
}: {
  icon: IconDefinition;
  size?: RoundedButtonSize;
  className?: string;
  contrast?: boolean;
}) {
  return (
    <div
      className={twMerge(
        clsx(
          baseClasses,
          sizeClasses[size],
          contrast ? contrastClasses : normalClasses,
          className
        )
      )}
    >
      <FontAwesomeIcon
        icon={icon}
        className={clsx(
          iconSizeClasses[size],
          "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        )}
      />
    </div>
  );
}

export const RoundedButton = (
  {
    icon,
    size = "md",
    onClick,
    className,
    submit,
    contrast,
    ref,
  }: {
    icon: IconDefinition;
    size?: RoundedButtonSize;
    onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
    className?: string;
    submit?: boolean;
    contrast?: boolean;
    ref?: Ref<HTMLButtonElement>;
  }) => {
  return (
    <button
      ref={ref}
      onClick={onClick}
      type={submit ? "submit" : "button"}
      className={twMerge(
        clsx(
          baseClasses,
          sizeClasses[size],
          contrast ? contrastClasses : normalClasses,
          className
        )
      )}
    >
      <FontAwesomeIcon
        icon={icon}
        className={clsx(
          iconSizeClasses[size],
          "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        )}
      />
    </button>
  );
};
