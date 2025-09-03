"use client";

import React, { forwardRef, MouseEvent } from "react";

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
        className={`block btn-round with-border-active focus-visible:ring ${
          contrast ? "btn-round-contrast" : "btn-round-normal"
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
        className={`btn-round with-border-active focus-visible:ring ${
          contrast ? "btn-round-contrast" : "btn-round-normal"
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
        className={`btn-round with-border-active focus-visible:ring ${
          contrast ? "btn-round-contrast" : "btn-round-normal"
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
        className={`btn-round-sm with-border-active focus-visible:ring ${
          contrast ? "btn-round-contrast" : "btn-round-normal"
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
        className={`btn-round-sm with-border-active focus-visible:ring ${
          contrast ? "btn-round-contrast" : "btn-round-normal"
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
        className={`btn-round-sm with-border-active focus-visible:ring ${
          contrast ? "btn-round-contrast" : "btn-round-normal"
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
