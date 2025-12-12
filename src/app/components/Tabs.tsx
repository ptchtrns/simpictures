"use client";

import Link from "next/link";
import { CSSProperties, MouseEvent, ReactNode, Ref } from "react";

export const Tabs = ({
  className,
  children,
  gap = 12,
  style,
  ref,
}: {
  className?: string;
  children: ReactNode;
  gap?: number;
  style?: CSSProperties;
  ref?: Ref<HTMLDivElement>;
}) => {
  return (
    <div
      className={`w-full px-2 flex gap-${gap} overflow-x-auto whitespace-nowrap ${className}`}
      style={{ ...style, WebkitOverflowScrolling: "touch" }}
      ref={ref}
    >
      {children}
    </div>
  );
};

export const Tab = ({
  active,
  href,
  onClick,
  children,
  className,
  activeStyle = "underline",
}: {
  active?: boolean;
  href?: string;
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  children: ReactNode;
  className?: string;
  activeStyle?: "underline" | "color";
}) => {
  return (
    <>
      {href ? (
        <>
          <Link
            href={href}
            className={`relative flex justify-start text-sm md:text-base ${active ? (activeStyle === "color" ? "text-sp-blue-400" : "font-bold") : "text-sp-gray-500 dark:text-sp-gray-400"} ${className}`}
          >
            {children}
            {active && activeStyle === "underline" && (
              <div className="absolute bottom-0.5 left-0.5 right-0 h-1 bg-sp-blue-400 rounded-full"></div>
            )}
          </Link>
        </>
      ) : (
        <button
          onClick={(e: MouseEvent<HTMLButtonElement>) => {
            e.preventDefault();
            if (onClick) onClick(e);
          }}
          className={`relative flex justify-start py-3 text-sm md:text-base ${active ? (activeStyle === "color" ? "text-sp-blue-400" : "font-bold") : "text-sp-gray-500 dark:text-sp-gray-400"} ${className}`}
        >
          {children}
          {active && activeStyle === "underline" && (
            <div className="absolute bottom-0.5 left-0.5 right-0.5 h-1 bg-sp-blue-400 rounded-full"></div>
          )}
        </button>
      )}
    </>
  );
};
