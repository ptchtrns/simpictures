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
      className={`w-full flex gap-${gap} ${className}`}
      style={style}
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
}: {
  active?: boolean;
  href?: string;
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  children: ReactNode;
  className?: string;
}) => {
  return (
    <>
      {href ? (
        <>
          <Link
            href={href}
            className={`relative flex justify-start py-3 ${active ? "font-bold" : "text-color-secondary"} ${className}`}
          >
            {children}
            {active && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-bmain rounded-full"></div>
            )}
          </Link>
        </>
      ) : (
        <button
          onClick={(e: MouseEvent<HTMLButtonElement>) => {
            e.preventDefault();
            if (onClick) onClick(e);
          }}
          className={`relative flex justify-start py-3 ${active ? "font-bold" : "text-color-secondary"} ${className}`}
        >
          {children}
          {active && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-bmain rounded-full"></div>
          )}
        </button>
      )}
    </>
  );
};

export const TabFiller = () => {
  return <div className="flex-grow"></div>;
};
