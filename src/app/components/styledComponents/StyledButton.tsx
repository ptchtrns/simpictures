"use client";

import React, { MouseEvent } from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { IconDefinition } from "@fortawesome/fontawesome-svg-core";

export function StyledButton({
  icon,
  onClick,
  text,
  className,
  buttonClassName,
  disabled,
  submit,
  value,
  name,
}: {
  icon: IconDefinition;
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  text: string;
  className?: string;
  buttonClassName?: string;
  disabled?: boolean;
  submit?: boolean;
  value?: string;
  name?: string;
}) {
  return (
    <>
      <div className={`block relative ${className}`}>
        <FontAwesomeIcon
          icon={icon}
          className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none text-xs"
        />
        <button
          type={submit ? "submit" : "button"}
          className={`btn w-full text-left ${buttonClassName}`}
          onClick={onClick}
          aria-disabled={disabled}
          name={name}
          value={value}
        >
          {text}
        </button>
      </div>
    </>
  );
}

export function StyledButtonLink({
  icon,
  href,
  text,
  className,
  btnClassName,
  isExternal,
}: {
  icon: IconDefinition;
  href: string;
  text: string;
  className?: string;
  btnClassName?: string;
  isExternal?: boolean;
}) {
  return (
    <>
      <div className={`block relative ${className}`}>
        <FontAwesomeIcon
          icon={icon}
          className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none text-xs"
        />
        <Link
          type="button"
          className={`btn w-full text-left ${btnClassName}`}
          href={href}
          {...(isExternal
            ? { target: "_blank", rel: "noopener noreferrer" }
            : {})}
        >
          {text}
        </Link>
      </div>
    </>
  );
}
