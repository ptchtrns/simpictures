"use client";

import React from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconDefinition } from "@fortawesome/fontawesome-svg-core";

export function StyledVerticalMenuButtonLink({
  href,
  isExternal,
  icon,
  text,
  className,
}: {
  href: string;
  isExternal?: boolean;
  icon: IconDefinition;
  text: string;
  className?: string;
}) {
  const pathname = usePathname();
  return (
    <>
      <Link
        href={href}
        {...(isExternal && { target: "_blank", rel: "noopener noreferrer" })}
        className={
          `w-full block py-3 relative ${
            pathname === href
              ? "text-black dark:text-white font-bold"
              : "text-bw2 hover:text-bw1 dark:text-bw3 dark:hover:text-bw4"
          } text-left ` + className
        }
      >
        <FontAwesomeIcon icon={icon} />{" "}
        <span className="absolute left-8">{text}</span>
      </Link>
    </>
  );
}

export function StyledVerticalMenuButton({
  icon,
  text,
  className,
  onClick,
}: {
  icon: IconDefinition;
  text: string;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <>
      <button
        className={
          "w-full block py-3 relative text-bw2 hover:text-bw1 dark:text-bw3 dark:hover:text-bw4 text-left " +
          className
        }
        onClick={onClick}
      >
        <FontAwesomeIcon icon={icon} />{" "}
        <span className="absolute left-8">{text}</span>
      </button>
    </>
  );
}
